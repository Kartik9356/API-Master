// ==========================================
// ui.js - DOM Elements and Visuals
// ==========================================

export const DOM = {
    method: document.getElementById('method'),
    url: document.getElementById('url'),
    jsonBody: document.getElementById('jsonBody'),
    headers: document.getElementById('headers'),
    sendBtn: document.getElementById('sendBtn'),
    tabResponse: document.getElementById('tabResponse'),
    tabCode: document.getElementById('tabCode'),
    responsePre: document.getElementById('responsePre'),
    codePre: document.getElementById('codePre'),
    responseOutput: document.getElementById('responseOutput'),
    codeSnippet: document.getElementById('codeSnippet'),
    responseStats: document.getElementById('responseStats'),
    codeLang: document.getElementById('codeLang'),
    copyBtn: document.getElementById('copyBtn'),
    resStatus: document.getElementById('resStatus'),
    resTime: document.getElementById('resTime'),
    resSize: document.getElementById('resSize'),
    
    // Feature Elements
    clearCookiesBtn: document.getElementById('clearCookiesBtn'),
    sideTabHistory: document.getElementById('sideTabHistory'),
    sideTabCollections: document.getElementById('sideTabCollections'),
    historyList: document.getElementById('historyList'),
    collectionsList: document.getElementById('collectionsList'),
    openSaveModalBtn: document.getElementById('openSaveModalBtn'),
    closeSaveModalBtn: document.getElementById('closeSaveModalBtn'),
    saveModal: document.getElementById('saveModal'),
    confirmSaveBtn: document.getElementById('confirmSaveBtn'),
    collectionName: document.getElementById('collectionName'),
    requestName: document.getElementById('requestName'),
    stressTestBtn: document.getElementById('stressTestBtn')
};

export let currentTab = 'response';

export function isValidJSON(text) {
    if (!text.trim()) return true;
    try { JSON.parse(text); return true; } catch (e) { return false; }
}

export function getSafeJson(str) {
    if (!str.trim()) return {};
    try { return JSON.parse(str); } catch (e) { return {}; }
}

export const CookieJar = {
    STORAGE_KEY: 'api_master_cookies',
    save(setCookieHeaders) {
        if (!setCookieHeaders) return;
        let cookies = JSON.parse(localStorage.getItem(this.STORAGE_KEY) || '{}');
        const cookieArray = Array.isArray(setCookieHeaders) ? setCookieHeaders : [setCookieHeaders];
        
        cookieArray.forEach(cookieStr => {
            const mainPart = cookieStr.split(';')[0]; 
            const [key, ...valParts] = mainPart.split('=');
            if (key && valParts.length > 0) cookies[key.trim()] = valParts.join('=').trim();
        });
        localStorage.setItem(this.STORAGE_KEY, JSON.stringify(cookies));
    },
    getCookieString() {
        const cookies = JSON.parse(localStorage.getItem(this.STORAGE_KEY) || '{}');
        return Object.entries(cookies).map(([k, v]) => `${k}=${v}`).join('; ');
    },
    clear() {
        localStorage.removeItem(this.STORAGE_KEY);
        alert("Cookie Jar cleared! Your session is reset.");
    }
};

export function switchToResponseTab() {
    currentTab = 'response';
    DOM.tabResponse.className = "font-bold text-green-400 border-b-2 border-green-400 pb-1 transition";
    DOM.tabCode.className = "font-bold text-gray-500 hover:text-gray-300 pb-1 transition";
    DOM.responsePre.classList.remove('hidden');
    DOM.codePre.classList.add('hidden');
    DOM.responseStats.classList.remove('hidden');
    DOM.codeLang.classList.add('hidden');
}

export function switchToCodeTab() {
    currentTab = 'code';
    DOM.tabCode.className = "font-bold text-green-400 border-b-2 border-green-400 pb-1 transition";
    DOM.tabResponse.className = "font-bold text-gray-500 hover:text-gray-300 pb-1 transition";
    DOM.codePre.classList.remove('hidden');
    DOM.responsePre.classList.add('hidden');
    DOM.codeLang.classList.remove('hidden');
    DOM.responseStats.classList.add('hidden');
    updateSnippet();
}

export function updateSnippet() {
    const method = DOM.method.value;
    const url = DOM.url.value || 'https://api.example.com/data';
    const headers = getSafeJson(DOM.headers.value);
    const body = getSafeJson(DOM.jsonBody.value);
    const lang = DOM.codeLang.value;

    let code = "", formatLang = "javascript";

    if (lang === 'fetch') {
        let options = { method };
        if (Object.keys(headers).length > 0) options.headers = headers;
        if (['POST', 'PUT', 'PATCH'].includes(method) && Object.keys(body).length > 0) options.body = "JSON_BODY_PLACEHOLDER";
        
        let optStr = JSON.stringify(options, null, 2).replace(/"([^(")"]+)":/g,"$1:");
        if (options.body) optStr = optStr.replace('"JSON_BODY_PLACEHOLDER"', `JSON.stringify(${JSON.stringify(body)})`);
        
        code = `const options = ${optStr};\n\nfetch("${url}", options)\n  .then(res => res.json())\n  .then(json => console.log(json))\n  .catch(err => console.error(err));`;
    } 
    else if (lang === 'axios') {
        let options = { method, url };
        if (Object.keys(headers).length > 0) options.headers = headers;
        if (['POST', 'PUT', 'PATCH'].includes(method) && Object.keys(body).length > 0) options.data = body;
        
        let optStr = JSON.stringify(options, null, 2).replace(/"([^(")"]+)":/g,"$1:");
        code = `const axios = require('axios');\n\nconst options = ${optStr};\n\naxios.request(options)\n  .then(res => console.log(res.data))\n  .catch(err => console.error(err));`;
    } 
    else if (lang === 'curl') {
        code = `curl --request ${method} \\\n  --url '${url}'`;
        for (const [k, v] of Object.entries(headers)) code += ` \\\n  --header '${k}: ${v}'`;
        if (['POST', 'PUT', 'PATCH'].includes(method) && Object.keys(body).length > 0) code += ` \\\n  --data '${JSON.stringify(body)}'`;
        formatLang = 'bash';
    }

    DOM.codeSnippet.textContent = code;
    DOM.codeSnippet.className = `language-${formatLang} text-sm`;
    DOM.codeSnippet.removeAttribute('data-highlighted');
    hljs.highlightElement(DOM.codeSnippet);
}

export function renderResponse(data) {
    if (data.error) {
        DOM.responseOutput.innerHTML = `<span class="text-red-400">Error: ${data.error}</span>`;
    } else {
        let finalData = data.data;
        if (typeof finalData === 'string') {
            try { finalData = JSON.parse(finalData); } catch (e) {}
        }
        DOM.responseOutput.textContent = JSON.stringify(finalData, null, 2);
        hljs.highlightElement(DOM.responseOutput);

        DOM.resStatus.innerText = `Status: ${data.status} ${data.statusText}`;
        DOM.resStatus.className = data.status >= 200 && data.status < 300 ? "text-green-400" : "text-red-400";
        DOM.resTime.innerText = `Time: ${data.duration} ms`;
        DOM.resSize.innerText = `Size: ${(JSON.stringify(data.data).length / 1024).toFixed(2)} KB`;
    }
}