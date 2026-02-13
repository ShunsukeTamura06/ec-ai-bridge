// EC AI Bridge - Content Script
// Extracts product data from supported EC sites

(function () {
    'use strict';

    // Detect which site we're on
    function detectSite() {
        const hostname = window.location.hostname;
        if (hostname.includes('amazon.co.jp') || hostname.includes('amazon.com')) return 'amazon';
        if (hostname.includes('rakuten.co.jp')) return 'rakuten';
        return null;
    }

    // Amazon product data extraction
    function extractAmazonData() {
        const data = {
            site: 'Amazon',
            url: window.location.href,
            title: '',
            price: '',
            rating: '',
            reviewCount: '',
            seller: '',
            category: '',
            description: '',
            features: [],
            imageUrl: ''
        };

        // Title
        const titleEl = document.querySelector('#productTitle');
        if (titleEl) data.title = titleEl.textContent.trim();

        // Price - try multiple selectors
        const priceSelectors = [
            '.a-price .a-offscreen',
            '#priceblock_ourprice',
            '#priceblock_dealprice',
            '.a-price-whole',
            '#corePrice_feature_div .a-price .a-offscreen',
            '#corePriceDisplay_desktop_feature_div .a-price .a-offscreen'
        ];
        for (const sel of priceSelectors) {
            const el = document.querySelector(sel);
            if (el) {
                data.price = el.textContent.trim();
                break;
            }
        }

        // Rating
        const ratingEl = document.querySelector('#acrPopover .a-icon-alt') ||
            document.querySelector('[data-hook="rating-out-of-text"]');
        if (ratingEl) data.rating = ratingEl.textContent.trim();

        // Review count
        const reviewEl = document.querySelector('#acrCustomerReviewText') ||
            document.querySelector('[data-hook="total-review-count"]');
        if (reviewEl) data.reviewCount = reviewEl.textContent.trim();

        // Seller
        const sellerEl = document.querySelector('#bylineInfo') ||
            document.querySelector('#sellerProfileTriggerId');
        if (sellerEl) data.seller = sellerEl.textContent.trim();

        // Category (breadcrumb)
        const breadcrumbs = document.querySelectorAll('#wayfinding-breadcrumbs_container a');
        if (breadcrumbs.length > 0) {
            data.category = Array.from(breadcrumbs).map(a => a.textContent.trim()).join(' > ');
        }

        // Description
        const descEl = document.querySelector('#productDescription p') ||
            document.querySelector('#productDescription');
        if (descEl) data.description = descEl.textContent.trim();

        // Feature bullets
        const features = document.querySelectorAll('#feature-bullets .a-list-item');
        data.features = Array.from(features)
            .map(el => el.textContent.trim())
            .filter(text => text.length > 0 && !text.includes('この商品について'));

        // Image
        const imgEl = document.querySelector('#landingImage') ||
            document.querySelector('#imgBlkFront');
        if (imgEl) data.imageUrl = imgEl.src || imgEl.getAttribute('data-old-hires') || '';

        return data;
    }

    // Rakuten product data extraction
    function extractRakutenData() {
        const data = {
            site: '楽天市場',
            url: window.location.href,
            title: '',
            price: '',
            rating: '',
            reviewCount: '',
            seller: '',
            category: '',
            description: '',
            features: [],
            imageUrl: ''
        };

        // Title
        const titleEl = document.querySelector('.item_name') ||
            document.querySelector('h1.normal_reserve_item_name') ||
            document.querySelector('[data-testid="item-name"]') ||
            document.querySelector('h1');
        if (titleEl) data.title = titleEl.textContent.trim();

        // Price
        const priceEl = document.querySelector('.price2') ||
            document.querySelector('.price--OX_YW') ||
            document.querySelector('[data-testid="price"]') ||
            document.querySelector('.important');
        if (priceEl) data.price = priceEl.textContent.trim();

        // Rating
        const ratingEl = document.querySelector('.revRvwUserEntryCnt') ||
            document.querySelector('[data-testid="review-stars"]');
        if (ratingEl) data.rating = ratingEl.textContent.trim();

        // Review count
        const reviewEl = document.querySelector('.revRvwCnt a') ||
            document.querySelector('[data-testid="review-count"]');
        if (reviewEl) data.reviewCount = reviewEl.textContent.trim();

        // Seller/Shop
        const sellerEl = document.querySelector('.shopName a') ||
            document.querySelector('[data-testid="shop-name"]') ||
            document.querySelector('.shop_name');
        if (sellerEl) data.seller = sellerEl.textContent.trim();

        // Category
        const breadcrumbs = document.querySelectorAll('.sdCate a, .b-breadcrumb a');
        if (breadcrumbs.length > 0) {
            data.category = Array.from(breadcrumbs).map(a => a.textContent.trim()).join(' > ');
        }

        // Description - get visible text from item description area
        const descEl = document.querySelector('.item_desc') ||
            document.querySelector('[data-testid="item-description"]') ||
            document.querySelector('.itemDescription');
        if (descEl) data.description = descEl.textContent.trim().substring(0, 1000);

        // Image
        const imgEl = document.querySelector('.rakutenLimitedId_ImageMain1-3 img') ||
            document.querySelector('[data-testid="item-image"] img') ||
            document.querySelector('.image_main img');
        if (imgEl) data.imageUrl = imgEl.src || '';

        return data;
    }

    // Main extraction function
    function extractProductData() {
        const site = detectSite();
        if (!site) return null;

        try {
            if (site === 'amazon') return extractAmazonData();
            if (site === 'rakuten') return extractRakutenData();
        } catch (error) {
            console.error('EC AI Bridge: Extraction error:', error);
            return null;
        }
        return null;
    }

    // Listen for extraction requests from popup/service worker
    chrome.runtime.onMessage.addListener((message, sender, sendResponse) => {
        if (message.type === 'EXTRACT_NOW') {
            const data = extractProductData();
            if (data && data.title) {
                // Also send to service worker for storage
                chrome.runtime.sendMessage({ type: 'EXTRACT_PRODUCT_DATA', data });
                sendResponse({ success: true, data });
            } else {
                sendResponse({ success: false, error: '商品情報を抽出できませんでした。対応する商品ページであることを確認してください。' });
            }
        }
        return true;
    });

    // Auto-extract on page load for supported product pages
    const site = detectSite();
    if (site) {
        // Wait a bit for dynamic content to load
        setTimeout(() => {
            const data = extractProductData();
            if (data && data.title) {
                chrome.runtime.sendMessage({ type: 'EXTRACT_PRODUCT_DATA', data });
            }
        }, 1500);
    }
})();
