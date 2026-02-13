// EC AI Bridge - Service Worker (Background Script)
// Handles message passing between content script, popup, and AI API

// Listen for messages from content script and popup
chrome.runtime.onMessage.addListener((message, sender, sendResponse) => {
    if (message.type === 'EXTRACT_PRODUCT_DATA') {
        // Forward extracted data - store it for popup access
        chrome.storage.session.set({ productData: message.data });
        sendResponse({ success: true });
        return true;
    }

    if (message.type === 'GET_PRODUCT_DATA') {
        // Popup requesting current product data
        chrome.storage.session.get('productData', (result) => {
            sendResponse({ data: result.productData || null });
        });
        return true;
    }

    if (message.type === 'ANALYZE_PRODUCT') {
        // Run AI analysis
        handleAIAnalysis(message.data, message.analysisType)
            .then(result => sendResponse({ success: true, result }))
            .catch(error => sendResponse({ success: false, error: error.message }));
        return true;
    }

    if (message.type === 'REQUEST_EXTRACTION') {
        // Popup asks content script to extract data from current tab
        chrome.tabs.query({ active: true, currentWindow: true }, (tabs) => {
            if (tabs[0]) {
                chrome.tabs.sendMessage(tabs[0].id, { type: 'EXTRACT_NOW' }, (response) => {
                    if (chrome.runtime.lastError) {
                        sendResponse({ success: false, error: 'このページはEC商品ページではありません' });
                    } else {
                        sendResponse(response);
                    }
                });
            }
        });
        return true;
    }
});

// Handle AI analysis requests
async function handleAIAnalysis(productData, analysisType) {
    // Get API key and model from storage
    const settings = await chrome.storage.local.get(['apiKey', 'model']);

    if (!settings.apiKey) {
        throw new Error('APIキーが設定されていません。設定ページからOpenAI APIキーを入力してください。');
    }

    const model = settings.model || 'gpt-4o-mini';
    const prompt = buildPrompt(productData, analysisType);

    const response = await fetch('https://api.openai.com/v1/chat/completions', {
        method: 'POST',
        headers: {
            'Content-Type': 'application/json',
            'Authorization': `Bearer ${settings.apiKey}`
        },
        body: JSON.stringify({
            model: model,
            messages: [
                { role: 'system', content: getSystemPrompt(analysisType) },
                { role: 'user', content: prompt }
            ],
            temperature: 0.7,
            max_tokens: 2000
        })
    });

    if (!response.ok) {
        const errorData = await response.json().catch(() => ({}));
        if (response.status === 401) {
            throw new Error('APIキーが無効です。設定ページで正しいキーを入力してください。');
        }
        if (response.status === 429) {
            throw new Error('APIレート制限に達しました。しばらくお待ちください。');
        }
        throw new Error(errorData.error?.message || `API error: ${response.status}`);
    }

    const data = await response.json();
    return data.choices[0].message.content;
}

function getSystemPrompt(analysisType) {
    if (analysisType === 'competitive') {
        return `あなたはEC（電子商取引）の専門マーケティングアナリストです。
商品ページの情報を分析し、以下の観点から詳細な競合分析レポートを作成してください：

1. **商品の強み** — この商品が競合に対して持つ優位性
2. **商品の弱み** — 改善が必要なポイント
3. **価格ポジション** — 価格設定の適切さと市場での位置づけ
4. **改善提案** — 具体的で実行可能な改善アクション（優先度順）
5. **総合スコア** — 100点満点での商品力評価

レポートは日本語で、マークダウン形式で出力してください。
具体的かつ実用的なアドバイスを心がけてください。`;
    }

    return `あなたはECサイトの商品コピーライティング専門家です。
商品情報を元に、売上を最大化するための改善された商品文案を3パターン作成してください。

各パターンには以下を含めてください：
1. **改善タイトル** — SEOとクリック率を最適化したタイトル
2. **キャッチコピー** — 購買意欲を刺激する一行コピー
3. **改善説明文** — 特徴・メリットを効果的に伝える説明文（箇条書き含む）
4. **改善ポイント解説** — なぜこの変更が効果的かの説明

出力は日本語で、マークダウン形式にしてください。
ECサイトでの検索上位表示とコンバージョン率向上を意識してください。`;
}

function buildPrompt(productData, analysisType) {
    const parts = [
        `【商品情報】`,
        `商品名: ${productData.title || '不明'}`,
        `価格: ${productData.price || '不明'}`,
        `評価: ${productData.rating || '不明'}`,
        `レビュー数: ${productData.reviewCount || '不明'}`,
        `販売元: ${productData.seller || '不明'}`,
        `サイト: ${productData.site || '不明'}`,
    ];

    if (productData.description) {
        parts.push(`\n【商品説明文】\n${productData.description}`);
    }

    if (productData.features && productData.features.length > 0) {
        parts.push(`\n【商品特徴】\n${productData.features.join('\n')}`);
    }

    if (productData.category) {
        parts.push(`\nカテゴリ: ${productData.category}`);
    }

    if (analysisType === 'competitive') {
        parts.push(`\n上記の商品情報を元に、詳細な競合分析レポートを作成してください。`);
    } else {
        parts.push(`\n上記の商品情報を元に、改善された商品文案を3パターン作成してください。`);
    }

    return parts.join('\n');
}

// Set badge when on supported pages
chrome.tabs.onUpdated.addListener((tabId, changeInfo, tab) => {
    if (changeInfo.status === 'complete' && tab.url) {
        const supportedSites = [
            'amazon.co.jp', 'amazon.com',
            'item.rakuten.co.jp', 'product.rakuten.co.jp'
        ];

        const isSupported = supportedSites.some(site => tab.url.includes(site));

        if (isSupported) {
            chrome.action.setBadgeText({ text: 'ON', tabId });
            chrome.action.setBadgeBackgroundColor({ color: '#6366f1', tabId });
        } else {
            chrome.action.setBadgeText({ text: '', tabId });
        }
    }
});
