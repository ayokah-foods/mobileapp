package co.uk.ayokah.mobile;

import android.os.Bundle;
import android.view.ViewGroup;
import android.webkit.WebView;

import androidx.activity.EdgeToEdge;
import androidx.swiperefreshlayout.widget.SwipeRefreshLayout;

import com.getcapacitor.BridgeActivity;

public class MainActivity extends BridgeActivity {
    @Override
    protected void onCreate(Bundle savedInstanceState) {
        super.onCreate(savedInstanceState);
        EdgeToEdge.enable(this);
        installNativePullToRefresh();
    }

    private void installNativePullToRefresh() {
        WebView webView = getBridge().getWebView();
        ViewGroup parent = (ViewGroup) webView.getParent();
        if (parent == null || parent instanceof SwipeRefreshLayout) return;

        int childIndex = parent.indexOfChild(webView);
        parent.removeView(webView);

        SwipeRefreshLayout refreshLayout = new SwipeRefreshLayout(this);
        refreshLayout.setLayoutParams(
            new ViewGroup.LayoutParams(
                ViewGroup.LayoutParams.MATCH_PARENT,
                ViewGroup.LayoutParams.MATCH_PARENT
            )
        );
        refreshLayout.addView(
            webView,
            new ViewGroup.LayoutParams(
                ViewGroup.LayoutParams.MATCH_PARENT,
                ViewGroup.LayoutParams.MATCH_PARENT
            )
        );
        refreshLayout.setOnRefreshListener(() -> {
            webView.reload();
            refreshLayout.postDelayed(
                () -> refreshLayout.setRefreshing(false),
                1200
            );
        });

        parent.addView(refreshLayout, childIndex);
    }
}
