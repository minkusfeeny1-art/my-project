package tn.appname.tbd;

import android.app.Activity;
import android.content.Intent;
import android.content.SharedPreferences;
import android.graphics.Color;
import android.net.Uri;
import android.os.Build;
import android.os.Bundle;
import android.util.Log;
import android.webkit.JavascriptInterface;
import android.webkit.WebChromeClient;
import android.webkit.WebSettings;
import android.webkit.WebView;
import android.webkit.WebViewClient;

import org.json.JSONArray;

/**
 * Shell around the web app: loads the pages from assets/www, lets the page open
 * store links in the phone browser and post notifications.
 */
public class MainActivity extends Activity {

    private static final String TAG = "AppNameTBD";
    private static final String START_URL = "file:///android_asset/www/index.html";
    static final String PREFS = "appname_tbd";
    static final String KEY_SETTINGS = "settings";

    private WebView web;

    @Override
    protected void onCreate(Bundle savedInstanceState) {
        super.onCreate(savedInstanceState);

        web = new WebView(this);
        WebSettings settings = web.getSettings();
        settings.setJavaScriptEnabled(true);
        settings.setDomStorageEnabled(true);
        settings.setAllowFileAccess(true);
        settings.setDatabaseEnabled(true);
        settings.setCacheMode(WebSettings.LOAD_DEFAULT);
        web.setBackgroundColor(Color.rgb(246, 247, 251));

        web.addJavascriptInterface(new Bridge(), "AndroidApp");
        web.setWebChromeClient(new WebChromeClient());
        web.setWebViewClient(new WebViewClient() {
            @Override
            public void onPageFinished(WebView view, String url) {
                saveSettings();
            }
        });

        setContentView(web);
        web.loadUrl(START_URL);

        DealCheckJobService.schedule(this);
        askNotificationPermission();
    }

    @Override
    protected void onPause() {
        saveSettings();
        super.onPause();
    }

    @Override
    public void onBackPressed() {
        if (web != null && web.canGoBack()) {
            web.goBack();
        } else {
            super.onBackPressed();
        }
    }

    /** Copy the alert rules from the page into shared storage for the background check. */
    private void saveSettings() {
        if (web == null) return;
        web.evaluateJavascript(
            "(window.AppNameTBD && window.AppNameTBD.getSettings) ? window.AppNameTBD.getSettings() : null",
            value -> {
                if (value == null || value.equals("null")) return;
                try {
                    String json = new JSONArray("[" + value + "]").getString(0);
                    SharedPreferences prefs = getSharedPreferences(PREFS, MODE_PRIVATE);
                    prefs.edit().putString(KEY_SETTINGS, json).apply();
                } catch (Exception e) {
                    Log.w(TAG, "Could not store settings", e);
                }
            });
    }

    private void askNotificationPermission() {
        if (Build.VERSION.SDK_INT >= 33) {
            if (checkSelfPermission("android.permission.POST_NOTIFICATIONS")
                    != android.content.pm.PackageManager.PERMISSION_GRANTED) {
                requestPermissions(new String[]{"android.permission.POST_NOTIFICATIONS"}, 1);
            }
        }
    }

    /** Methods the page can call. */
    private class Bridge {

        @JavascriptInterface
        public void openUrl(String url) {
            if (url == null) return;
            if (!url.startsWith("http://") && !url.startsWith("https://")) return;
            try {
                Intent intent = new Intent(Intent.ACTION_VIEW, Uri.parse(url));
                intent.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK);
                startActivity(intent);
            } catch (Exception e) {
                Log.w(TAG, "No browser for " + url, e);
            }
        }

        @JavascriptInterface
        public void postNotification(String title, String body) {
            Notifications.show(MainActivity.this, title, body);
        }
    }
}
