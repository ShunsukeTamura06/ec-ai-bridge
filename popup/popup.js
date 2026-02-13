// EC AI Bridge - Popup Logic
document.addEventListener('DOMContentLoaded', () => {
    // View elements
    const views = {
        noApi: document.getElementById('noApiView'),
        noProduct: document.getElementById('noProductView'),
        loading: document.getElementById('loadingView'),
        main: document.getElementById('mainView'),
        analyzing: document.getElementById('analyzingView'),
        results: document.getElementById('resultsView'),
        error: document.getElementById('errorView')
    };

    // Buttons
    const settingsBtn = document.getElementById('settingsBtn');
    const goToSettings = document.getElementById('goToSettings');
    const analyzeBtn = document.getElementById('analyzeBtn');
    const copywriteBtn = document.getElementById('copywriteBtn');
    const backBtn = document.getElementById('backBtn');
    const copyResultBtn = document.getElementById('copyResultBtn');
    const retryBtn = document.getElementById('retryBtn');

    // Data elements
    const apiBadge = document.getElementById('apiBadge');
    const siteBadge = document.getElementById('siteBadge');
    const productTitle = document.getElementById('productTitle');
    const productPrice = document.getElementById('productPrice');
    const productRating = document.getElementById('productRating');
    const productReviews = document.getElementById('productReviews');
    const analyzingLabel = document.getElementById('analyzingLabel');
    const resultContent = document.getElementById('resultContent');
    const errorTitle = document.getElementById('errorTitle');
    const errorMessage = document.getElementById('errorMessage');

    let currentProductData = null;
    let lastAnalysisType = null;

    // Show a specific view, hide all others
    function showView(viewName) {
        Object.entries(views).forEach(([name, el]) => {
            el.style.display = name === viewName ? 'block' : 'none';
        });
    }

    // Open settings
    function openSettings() {
        chrome.runtime.openOptionsPage();
    }

    settingsBtn.addEventListener('click', openSettings);
    goToSettings.addEventListener('click', openSettings);

    // Initialize
    async function init() {
        // Check API key
        const settings = await chrome.storage.local.get(['apiKey']);
        const hasApiKey = !!settings.apiKey;

        if (hasApiKey) {
            apiBadge.textContent = 'API設定済み';
            apiBadge.className = 'badge badge-success';
        } else {
            apiBadge.textContent = 'API未設定';
            apiBadge.className = 'badge badge-warning';
            showView('noApi');
            return;
        }

        // Show loading while we try to extract data
        showView('loading');

        // Request data extraction from content script
        chrome.runtime.sendMessage({ type: 'REQUEST_EXTRACTION' }, (response) => {
            if (chrome.runtime.lastError || !response || !response.success) {
                // Not on a product page - check if we have cached data
                chrome.runtime.sendMessage({ type: 'GET_PRODUCT_DATA' }, (cached) => {
                    if (cached && cached.data) {
                        displayProduct(cached.data);
                    } else {
                        showView('noProduct');
                    }
                });
                return;
            }

            if (response.data) {
                displayProduct(response.data);
            } else {
                showView('noProduct');
            }
        });
    }

    // Display product data
    function displayProduct(data) {
        currentProductData = data;

        siteBadge.textContent = data.site || 'EC';
        productTitle.textContent = data.title || '商品名不明';
        productPrice.textContent = data.price || '—';
        productRating.textContent = data.rating ? data.rating.replace('5つ星のうち', '★') : '—';
        productReviews.textContent = data.reviewCount || '—';

        showView('main');
    }

    // Run AI analysis
    async function runAnalysis(type) {
        if (!currentProductData) return;

        lastAnalysisType = type;
        analyzingLabel.textContent = type === 'competitive' ? '競合分析中...' : '文案作成中...';
        showView('analyzing');

        chrome.runtime.sendMessage(
            {
                type: 'ANALYZE_PRODUCT',
                data: currentProductData,
                analysisType: type
            },
            (response) => {
                if (chrome.runtime.lastError) {
                    showError('通信エラー', chrome.runtime.lastError.message);
                    return;
                }

                if (response && response.success) {
                    displayResults(response.result);
                } else {
                    showError('分析エラー', response?.error || '不明なエラーが発生しました。');
                }
            }
        );
    }

    analyzeBtn.addEventListener('click', () => runAnalysis('competitive'));
    copywriteBtn.addEventListener('click', () => runAnalysis('copywrite'));

    // Display AI results
    function displayResults(markdown) {
        // Simple markdown to HTML conversion
        const html = renderMarkdown(markdown);
        resultContent.innerHTML = html;
        showView('results');
    }

    // Back to main view
    backBtn.addEventListener('click', () => {
        if (currentProductData) {
            showView('main');
        } else {
            init();
        }
    });

    // Copy results
    copyResultBtn.addEventListener('click', () => {
        const text = resultContent.innerText;
        navigator.clipboard.writeText(text).then(() => {
            // Show feedback
            const originalSvg = copyResultBtn.innerHTML;
            copyResultBtn.innerHTML = `
        <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="var(--success)" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
          <polyline points="20 6 9 17 4 12"/>
        </svg>`;
            setTimeout(() => {
                copyResultBtn.innerHTML = originalSvg;
            }, 2000);
        });
    });

    // Retry
    retryBtn.addEventListener('click', () => {
        if (lastAnalysisType && currentProductData) {
            runAnalysis(lastAnalysisType);
        } else {
            init();
        }
    });

    // Show error
    function showError(title, message) {
        errorTitle.textContent = title;
        errorMessage.textContent = message;
        showView('error');
    }

    // Simple Markdown renderer
    function renderMarkdown(text) {
        if (!text) return '';

        let html = text
            // Escape HTML
            .replace(/&/g, '&amp;')
            .replace(/</g, '&lt;')
            .replace(/>/g, '&gt;')
            // Headers
            .replace(/^### (.+)$/gm, '<h3>$1</h3>')
            .replace(/^## (.+)$/gm, '<h2>$1</h2>')
            .replace(/^# (.+)$/gm, '<h1>$1</h1>')
            // Bold & Italic
            .replace(/\*\*\*(.+?)\*\*\*/g, '<strong><em>$1</em></strong>')
            .replace(/\*\*(.+?)\*\*/g, '<strong>$1</strong>')
            .replace(/\*(.+?)\*/g, '<em>$1</em>')
            // Code
            .replace(/`(.+?)`/g, '<code>$1</code>')
            // Horizontal rule
            .replace(/^---$/gm, '<hr style="border:none;border-top:1px solid var(--border-subtle);margin:var(--space-4) 0;">')
            // Unordered lists
            .replace(/^[*-] (.+)$/gm, '<li>$1</li>')
            // Ordered lists
            .replace(/^\d+\. (.+)$/gm, '<li>$1</li>')
            // Paragraphs
            .replace(/\n\n/g, '</p><p>')
            // Line breaks
            .replace(/\n/g, '<br>');

        // Wrap consecutive <li> elements in <ul>
        html = html.replace(/((?:<li>.*?<\/li><br>?)+)/g, (match) => {
            const cleaned = match.replace(/<br>/g, '');
            return `<ul>${cleaned}</ul>`;
        });

        return `<p>${html}</p>`;
    }

    // Start
    init();
});
