package tn.appname.tbd;

import android.app.job.JobInfo;
import android.app.job.JobParameters;
import android.app.job.JobScheduler;
import android.app.job.JobService;
import android.content.ComponentName;
import android.content.Context;
import android.content.SharedPreferences;
import android.util.Log;

import org.json.JSONArray;
import org.json.JSONObject;

import java.io.BufferedReader;
import java.io.InputStreamReader;
import java.net.HttpURLConnection;
import java.net.URL;
import java.nio.charset.StandardCharsets;
import java.text.SimpleDateFormat;
import java.util.ArrayList;
import java.util.Date;
import java.util.HashSet;
import java.util.List;
import java.util.Locale;
import java.util.Set;
import java.util.TimeZone;

/**
 * Background check, run by JobScheduler about every 6 hours. Downloads the
 * GitHub feed, compares it with the deal ids already seen, and posts one
 * notification when a new deal matches the user's rules.
 */
public class DealCheckJobService extends JobService {

    private static final String TAG = "AppNameTBD";
    private static final int JOB_ID = 4211;
    private static final long PERIOD_MS = 6L * 60L * 60L * 1000L;
    private static final String DEFAULT_FEED =
        "https://raw.githubusercontent.com/minkusfeeny1-art/my-project/main/data/deals.json";
    private static final String KEY_KNOWN = "known_ids";

    static void schedule(Context context) {
        JobScheduler scheduler = (JobScheduler) context.getSystemService(Context.JOB_SCHEDULER_SERVICE);
        if (scheduler == null) return;
        if (scheduler.getPendingJob(JOB_ID) != null) return;

        ComponentName component = new ComponentName(context, DealCheckJobService.class);
        JobInfo info = new JobInfo.Builder(JOB_ID, component)
            .setRequiredNetworkType(JobInfo.NETWORK_TYPE_ANY)
            .setPeriodic(PERIOD_MS)
            .setPersisted(true)
            .build();
        scheduler.schedule(info);
    }

    @Override
    public boolean onStartJob(JobParameters params) {
        new Thread(() -> {
            try {
                check();
            } catch (Exception e) {
                Log.w(TAG, "Background check failed", e);
            } finally {
                jobFinished(params, false);
            }
        }).start();
        return true;
    }

    @Override
    public boolean onStopJob(JobParameters params) {
        return false;
    }

    private void check() throws Exception {
        SharedPreferences prefs = getSharedPreferences(MainActivity.PREFS, MODE_PRIVATE);
        String raw = prefs.getString(MainActivity.KEY_SETTINGS, null);
        if (raw == null) return;

        JSONObject settings = new JSONObject(raw);
        String feedUrl = settings.optString("feedUrl", DEFAULT_FEED);
        boolean notify = settings.optBoolean("notify", true);
        boolean hasMax = !settings.isNull("maxPrice");
        double maxPrice = hasMax ? settings.optDouble("maxPrice", 0) : 0;
        double minDiscount = settings.optDouble("minDiscount", 0);

        Set<String> followed = new HashSet<>();
        JSONObject storeNames = new JSONObject();
        JSONArray stores = settings.optJSONArray("stores");
        if (stores != null) {
            for (int i = 0; i < stores.length(); i++) {
                JSONObject store = stores.optJSONObject(i);
                if (store == null) continue;
                String id = store.optString("id");
                followed.add(id);
                storeNames.put(id, store.optString("name", "a store"));
            }
        }

        JSONArray deals = fetchDeals(feedUrl);
        if (deals == null) return;

        Set<String> known = new HashSet<>(prefs.getStringSet(KEY_KNOWN, new HashSet<String>()));
        Set<String> allIds = new HashSet<>();

        List<JSONObject> matched = new ArrayList<>();
        for (int i = 0; i < deals.length(); i++) {
            JSONObject deal = deals.optJSONObject(i);
            if (deal == null) continue;
            String id = deal.optString("id");
            if (id.isEmpty()) continue;
            allIds.add(id);
            if (known.contains(id)) continue;
            if (!isAvailable(deal)) continue;
            if (!followed.contains(deal.optString("storeId"))) continue;

            double price = deal.optDouble("price", 0);
            double oldPrice = deal.optDouble("oldPrice", 0);
            double pct = oldPrice > price && oldPrice > 0 ? (oldPrice - price) / oldPrice * 100.0 : 0;

            if (hasMax && price > maxPrice) continue;
            if (minDiscount > 0 && pct < minDiscount) continue;
            deal.put("_pct", pct);
            matched.add(deal);
        }

        prefs.edit().putStringSet(KEY_KNOWN, allIds).apply();
        if (!notify || matched.isEmpty()) return;

        // Pick the biggest discount as the headline.
        JSONObject top = matched.get(0);
        for (JSONObject deal : matched) {
            if (deal.optDouble("_pct", 0) > top.optDouble("_pct", 0)) top = deal;
        }

        String storeName = storeNames.optString(top.optString("storeId"), "a store");
        int pct = (int) Math.round(top.optDouble("_pct", 0));
        double price = top.optDouble("price", 0);

        StringBuilder body = new StringBuilder();
        body.append(top.optString("title", "A deal"));
        body.append(" — ");
        if (pct > 0) body.append(pct).append("% off, now ");
        body.append(trimNumber(price)).append(" TND.");
        String range = validityRange(top.optString("start", ""), top.optString("end", ""));
        if (!range.isEmpty()) body.append(" Valid ").append(range).append(".");
        if (matched.size() > 1) body.append(" +").append(matched.size() - 1).append(" more deals.");

        Notifications.show(this, "🔥 New deal at " + storeName + "!", body.toString());
    }

    /** Only notify for deals in stock and inside their validity dates. */
    private static boolean isAvailable(JSONObject deal) {
        if (!deal.optBoolean("stock", true)) return false;
        if (!deal.optBoolean("available", true)) return false;
        if (deal.optBoolean("soldOut", false)) return false;

        String today = new SimpleDateFormat("yyyy-MM-dd", Locale.US).format(new Date());
        String end = deal.optString("end", "");
        if (end.length() >= 10 && end.substring(0, 10).compareTo(today) < 0) return false;
        String start = deal.optString("start", "");
        if (start.length() >= 10 && start.substring(0, 10).compareTo(today) > 0) return false;
        return true;
    }

    private JSONArray fetchDeals(String feedUrl) throws Exception {
        HttpURLConnection connection = (HttpURLConnection) new URL(feedUrl).openConnection();
        connection.setConnectTimeout(15000);
        connection.setReadTimeout(20000);
        connection.setRequestProperty("Accept", "application/json");
        connection.setRequestProperty("Cache-Control", "no-cache");
        try {
            if (connection.getResponseCode() != 200) return null;
            StringBuilder text = new StringBuilder();
            try (BufferedReader reader = new BufferedReader(
                    new InputStreamReader(connection.getInputStream(), StandardCharsets.UTF_8))) {
                String line;
                while ((line = reader.readLine()) != null) text.append(line);
            }
            String raw = text.toString();
            if (raw.trim().startsWith("[")) return new JSONArray(raw);
            return new JSONObject(raw).optJSONArray("deals");
        } finally {
            connection.disconnect();
        }
    }

    private static String trimNumber(double value) {
        String text = String.format(Locale.US, "%.2f", value);
        while (text.endsWith("0")) text = text.substring(0, text.length() - 1);
        if (text.endsWith(".")) text = text.substring(0, text.length() - 1);
        return text;
    }

    private static String validityRange(String start, String end) {
        String from = shortDate(start);
        String to = shortDate(end);
        if (!from.isEmpty() && !to.isEmpty()) return "from " + from + " to " + to;
        if (!to.isEmpty()) return "until " + to;
        if (!from.isEmpty()) return "from " + from;
        return "";
    }

    private static String shortDate(String iso) {
        if (iso == null || iso.length() < 10) return "";
        try {
            SimpleDateFormat in = new SimpleDateFormat("yyyy-MM-dd", Locale.US);
            in.setTimeZone(TimeZone.getTimeZone("UTC"));
            Date date = in.parse(iso.substring(0, 10));
            if (date == null) return "";
            SimpleDateFormat out = new SimpleDateFormat("d MMM", Locale.ENGLISH);
            out.setTimeZone(TimeZone.getTimeZone("UTC"));
            return out.format(date);
        } catch (Exception e) {
            return "";
        }
    }
}
