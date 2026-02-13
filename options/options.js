// Options Page Logic
document.addEventListener('DOMContentLoaded', () => {
    const apiKeyInput = document.getElementById('apiKey');
    const modelSelect = document.getElementById('model');
    const saveBtn = document.getElementById('saveBtn');
    const testBtn = document.getElementById('testBtn');
    const toggleBtn = document.getElementById('toggleVisibility');
    const statusBadge = document.getElementById('statusBadge');
    const testResult = document.getElementById('testResult');

    // Load saved settings
    chrome.storage.local.get(['apiKey', 'model'], (result) => {
        if (result.apiKey) {
            apiKeyInput.value = result.apiKey;
            updateStatus(true);
        }
        if (result.model) {
            modelSelect.value = result.model;
        }
    });

    // Toggle password visibility
    toggleBtn.addEventListener('click', () => {
        const isPassword = apiKeyInput.type === 'password';
        apiKeyInput.type = isPassword ? 'text' : 'password';
        toggleBtn.innerHTML = isPassword
            ? `<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
          <path d="M17.94 17.94A10.07 10.07 0 0 1 12 20c-7 0-11-8-11-8a18.45 18.45 0 0 1 5.06-5.94M9.9 4.24A9.12 9.12 0 0 1 12 4c7 0 11 8 11 8a18.5 18.5 0 0 1-2.16 3.19m-6.72-1.07a3 3 0 1 1-4.24-4.24"/>
          <line x1="1" y1="1" x2="23" y2="23"/>
        </svg>`
            : `<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
          <path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z"/>
          <circle cx="12" cy="12" r="3"/>
        </svg>`;
    });

    // Save settings
    saveBtn.addEventListener('click', () => {
        const apiKey = apiKeyInput.value.trim();
        const model = modelSelect.value;

        if (!apiKey) {
            showTestResult('APIキーを入力してください。', false);
            return;
        }

        if (!apiKey.startsWith('sk-')) {
            showTestResult('APIキーは "sk-" で始まる必要があります。', false);
            return;
        }

        chrome.storage.local.set({ apiKey, model }, () => {
            updateStatus(true);
            showTestResult('✅ 設定を保存しました。', true);
        });
    });

    // Test API connection
    testBtn.addEventListener('click', async () => {
        const apiKey = apiKeyInput.value.trim();

        if (!apiKey) {
            showTestResult('APIキーを入力してください。', false);
            return;
        }

        testBtn.disabled = true;
        testBtn.innerHTML = '<div class="spinner spinner-sm"></div> テスト中...';

        try {
            const response = await fetch('https://api.openai.com/v1/chat/completions', {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                    'Authorization': `Bearer ${apiKey}`
                },
                body: JSON.stringify({
                    model: modelSelect.value,
                    messages: [{ role: 'user', content: 'Hello' }],
                    max_tokens: 5
                })
            });

            if (response.ok) {
                showTestResult('✅ 接続テスト成功！APIキーは有効です。', true);
            } else {
                const data = await response.json().catch(() => ({}));
                if (response.status === 401) {
                    showTestResult('❌ APIキーが無効です。キーを確認してください。', false);
                } else if (response.status === 429) {
                    showTestResult('⚠️ レート制限中です。少し待ってからお試しください。', false);
                } else {
                    showTestResult(`❌ エラー: ${data.error?.message || response.status}`, false);
                }
            }
        } catch (error) {
            showTestResult(`❌ 接続エラー: ${error.message}`, false);
        } finally {
            testBtn.disabled = false;
            testBtn.innerHTML = `
        <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
          <polyline points="20 6 9 17 4 12"/>
        </svg>
        接続テスト`;
        }
    });

    function updateStatus(isSet) {
        statusBadge.textContent = isSet ? '設定済み' : '未設定';
        statusBadge.className = `badge ${isSet ? 'badge-success' : 'badge-warning'}`;
    }

    function showTestResult(message, isSuccess) {
        testResult.style.display = 'block';
        testResult.textContent = message;
        testResult.className = `test-result ${isSuccess ? 'success' : 'error'}`;

        // Auto-hide after 5s
        setTimeout(() => {
            testResult.style.display = 'none';
        }, 5000);
    }
});
