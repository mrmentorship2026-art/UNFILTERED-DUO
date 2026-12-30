package com.unfilteredduo.app;

import android.app.Activity;
import android.content.ActivityNotFoundException;
import android.content.Intent;
import android.graphics.Color;
import android.net.Uri;
import android.os.Bundle;
import android.webkit.WebResourceError;
import android.webkit.WebResourceRequest;
import android.webkit.WebResourceResponse;
import android.webkit.WebSettings;
import android.webkit.WebView;
import android.webkit.WebViewClient;

public class MainActivity extends Activity {
    private WebView web;
    // Online copy first, so app changes reach mentees without reinstalling.
    private static final String ONLINE = "https://mrmentorship2026-art.github.io/UNFILTERED-DUO/";
    private static final String OFFLINE = "file:///android_asset/index.html";

    @Override
    protected void onCreate(Bundle state) {
        super.onCreate(state);
        web = new WebView(this);
        web.setBackgroundColor(Color.rgb(7, 4, 15));
        WebSettings s = web.getSettings();
        s.setJavaScriptEnabled(true);
        s.setDomStorageEnabled(true);
        web.setWebViewClient(new WebViewClient() {
            @Override
            public boolean shouldOverrideUrlLoading(WebView view, WebResourceRequest request) {
                String url = request.getUrl().toString();
                if (url.startsWith(ONLINE) || url.equals(OFFLINE)) return false;
                try {
                    startActivity(new Intent(Intent.ACTION_VIEW, Uri.parse(url)));
                } catch (ActivityNotFoundException ignored) {
                }
                return true;
            }

            @Override
            public void onReceivedError(WebView view, WebResourceRequest request, WebResourceError error) {
                if (request.isForMainFrame()) view.loadUrl(OFFLINE);
            }

            @Override
            public void onReceivedHttpError(WebView view, WebResourceRequest request, WebResourceResponse response) {
                if (request.isForMainFrame()) view.loadUrl(OFFLINE);
            }
        });
        setContentView(web);
        web.loadUrl(ONLINE);
    }

    // Back closes the open panel or returns Home; on Home it plays the closing animation first.
    @Override
    public void onBackPressed() {
        web.evaluateJavascript("window.tudBack ? window.tudBack() : 'exit'", result -> {
            if ("\"exit\"".equals(result)) web.postDelayed(this::finish, 1100);
        });
    }
}
