// ===== Configuration =====
const CONFIG = {
    API_BASE_URL: window.location.origin,
    TOAST_DURATION: 3000,
    QR_REFRESH_INTERVAL: 45000, // 45 seconds
};

// ===== State Management =====
let currentTab = 'pair-code';
let qrRefreshTimer = null;

// ===== DOM Elements =====
const elements = {
    // Tabs
    tabButtons: document.querySelectorAll('.tab-btn'),
    tabPanes: document.querySelectorAll('.tab-pane'),
    
    // Pair Code Elements
    phoneInput: document.getElementById('phone-input'),
    generatePairBtn: document.getElementById('generate-pair-btn'),
    codeDisplay: document.getElementById('code-display'),
    codePlaceholder: document.querySelector('.code-placeholder'),
    codeResult: document.querySelector('.code-result'),
    pairCodeText: document.getElementById('pair-code-text'),
    copyPairBtn: document.getElementById('copy-pair-btn'),
    
    // QR Code Elements
    qrPlaceholder: document.getElementById('qr-placeholder'),
    qrResult: document.getElementById('qr-result'),
    qrImage: document.getElementById('qr-image'),
    refreshQrBtn: document.getElementById('refresh-qr-btn'),
    
    // Toast
    toast: document.getElementById('toast'),
    toastMessage: document.getElementById('toast-message'),
};

// ===== Utility Functions =====
function showToast(message, duration = CONFIG.TOAST_DURATION) {
    elements.toastMessage.textContent = message;
    elements.toast.classList.add('show');
    
    setTimeout(() => {
        elements.toast.classList.remove('show');
    }, duration);
}

function validatePhoneNumber(phone) {
    // Remove all non-digit characters
    const cleaned = phone.replace(/\D/g, '');
    
    // Check if it's a valid length (typically 10-15 digits)
    if (cleaned.length < 10 || cleaned.length > 15) {
        return { valid: false, message: 'رقم الهاتف غير صحيح. يجب أن يكون بين 10-15 رقماً' };
    }
    
    // Check if it starts with a country code
    if (!cleaned.match(/^[1-9]/)) {
        return { valid: false, message: 'يجب أن يبدأ الرقم برمز الدولة (مثال: 212 للمغرب)' };
    }
    
    return { valid: true, cleaned };
}

function setButtonLoading(button, loading) {
    if (loading) {
        button.classList.add('loading');
        button.disabled = true;
    } else {
        button.classList.remove('loading');
        button.disabled = false;
    }
}

async function copyToClipboard(text) {
    try {
        await navigator.clipboard.writeText(text);
        return true;
    } catch (err) {
        // Fallback for older browsers
        const textArea = document.createElement('textarea');
        textArea.value = text;
        textArea.style.position = 'fixed';
        textArea.style.left = '-999999px';
        document.body.appendChild(textArea);
        textArea.select();
        
        try {
            document.execCommand('copy');
            document.body.removeChild(textArea);
            return true;
        } catch (err) {
            document.body.removeChild(textArea);
            return false;
        }
    }
}

// ===== Tab Switching =====
function switchTab(tabName) {
    currentTab = tabName;
    
    // Update tab buttons
    elements.tabButtons.forEach(btn => {
        if (btn.dataset.tab === tabName) {
            btn.classList.add('active');
        } else {
            btn.classList.remove('active');
        }
    });
    
    // Update tab panes
    elements.tabPanes.forEach(pane => {
        if (pane.id === tabName) {
            pane.classList.add('active');
        } else {
            pane.classList.remove('active');
        }
    });
    
    // Handle QR code loading when switching to QR tab
    if (tabName === 'qr-code') {
        loadQRCode();
    } else {
        // Clear QR refresh timer when switching away
        if (qrRefreshTimer) {
            clearInterval(qrRefreshTimer);
            qrRefreshTimer = null;
        }
    }
}

// ===== Pair Code Functions =====
async function generatePairCode() {
    const phone = elements.phoneInput.value.trim();
    
    // Validate phone number
    const validation = validatePhoneNumber(phone);
    if (!validation.valid) {
        showToast(validation.message);
        return;
    }
    
    setButtonLoading(elements.generatePairBtn, true);
    
    try {
        const response = await fetch(`${CONFIG.API_BASE_URL}/api/pair-code`, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
            },
            body: JSON.stringify({ phone: validation.cleaned }),
        });
        
        const data = await response.json();
        
        if (data.success && data.code) {
            displayPairCode(data.code);
            showToast('تم توليد الكود بنجاح!');
        } else {
            throw new Error(data.message || 'فشل في توليد الكود');
        }
    } catch (error) {
        console.error('Error generating pair code:', error);
        showToast('حدث خطأ أثناء توليد الكود. حاول مرة أخرى.');
    } finally {
        setButtonLoading(elements.generatePairBtn, false);
    }
}

function displayPairCode(code) {
    elements.pairCodeText.textContent = code;
    elements.codePlaceholder.style.display = 'none';
    elements.codeResult.style.display = 'block';
}

async function copyPairCode() {
    const code = elements.pairCodeText.textContent;
    const success = await copyToClipboard(code);
    
    if (success) {
        showToast('تم نسخ الكود بنجاح! ✓');
        
        // Visual feedback
        const originalText = elements.copyPairBtn.innerHTML;
        elements.copyPairBtn.innerHTML = '<i class="fas fa-check"></i><span>تم النسخ!</span>';
        
        setTimeout(() => {
            elements.copyPairBtn.innerHTML = originalText;
        }, 2000);
    } else {
        showToast('فشل في نسخ الكود. حاول مرة أخرى.');
    }
}

// ===== QR Code Functions =====
async function loadQRCode() {
    elements.qrPlaceholder.style.display = 'block';
    elements.qrResult.style.display = 'none';
    
    try {
        const response = await fetch(`${CONFIG.API_BASE_URL}/api/qr-code`);
        const data = await response.json();
        
        if (data.success && data.qr) {
            displayQRCode(data.qr);
            
            // Set up auto-refresh
            if (qrRefreshTimer) {
                clearInterval(qrRefreshTimer);
            }
            qrRefreshTimer = setInterval(() => {
                if (currentTab === 'qr-code') {
                    loadQRCode();
                }
            }, CONFIG.QR_REFRESH_INTERVAL);
        } else {
            throw new Error(data.message || 'فشل في تحميل رمز QR');
        }
    } catch (error) {
        console.error('Error loading QR code:', error);
        elements.qrPlaceholder.innerHTML = `
            <div class="qr-loader">
                <i class="fas fa-exclamation-circle" style="font-size: 3rem; color: var(--accent-pink); margin-bottom: 1rem;"></i>
                <p>حدث خطأ أثناء تحميل رمز QR</p>
                <button onclick="loadQRCode()" style="margin-top: 1rem; padding: 0.5rem 1rem; background: var(--primary-gradient); border: none; border-radius: 8px; color: white; cursor: pointer;">
                    إعادة المحاولة
                </button>
            </div>
        `;
    }
}

function displayQRCode(qrDataUrl) {
    elements.qrImage.src = qrDataUrl;
    elements.qrPlaceholder.style.display = 'none';
    elements.qrResult.style.display = 'block';
}

function refreshQRCode() {
    loadQRCode();
    showToast('جاري تحديث رمز QR...');
}

// ===== Event Listeners =====
function initializeEventListeners() {
    // Tab switching
    elements.tabButtons.forEach(btn => {
        btn.addEventListener('click', () => {
            switchTab(btn.dataset.tab);
        });
    });
    
    // Pair code generation
    elements.generatePairBtn.addEventListener('click', generatePairCode);
    
    // Allow Enter key to generate pair code
    elements.phoneInput.addEventListener('keypress', (e) => {
        if (e.key === 'Enter') {
            generatePairCode();
        }
    });
    
    // Phone input formatting (auto-remove spaces and special chars except +)
    elements.phoneInput.addEventListener('input', (e) => {
        let value = e.target.value;
        // Allow only digits and + at the start
        value = value.replace(/[^\d+]/g, '');
        if (value.indexOf('+') > 0) {
            value = value.replace(/\+/g, '');
        }
        e.target.value = value;
    });
    
    // Copy pair code
    elements.copyPairBtn.addEventListener('click', copyPairCode);
    
    // Refresh QR code
    elements.refreshQrBtn.addEventListener('click', refreshQRCode);
}

// ===== Keyboard Shortcuts =====
function initializeKeyboardShortcuts() {
    document.addEventListener('keydown', (e) => {
        // Ctrl/Cmd + 1: Switch to Pair Code tab
        if ((e.ctrlKey || e.metaKey) && e.key === '1') {
            e.preventDefault();
            switchTab('pair-code');
        }
        
        // Ctrl/Cmd + 2: Switch to QR Code tab
        if ((e.ctrlKey || e.metaKey) && e.key === '2') {
            e.preventDefault();
            switchTab('qr-code');
        }
        
        // Ctrl/Cmd + C: Copy code (when code is displayed)
        if ((e.ctrlKey || e.metaKey) && e.key === 'c' && elements.codeResult.style.display === 'block') {
            if (document.activeElement !== elements.phoneInput) {
                e.preventDefault();
                copyPairCode();
            }
        }
    });
}

// ===== Animations =====
function initializeAnimations() {
    // Add entrance animations to elements
    const observer = new IntersectionObserver((entries) => {
        entries.forEach(entry => {
            if (entry.isIntersecting) {
                entry.target.style.opacity = '1';
                entry.target.style.transform = 'translateY(0)';
            }
        });
    }, { threshold: 0.1 });
    
    // Observe instruction sections
    document.querySelectorAll('.instructions').forEach(el => {
        el.style.opacity = '0';
        el.style.transform = 'translateY(20px)';
        el.style.transition = 'all 0.6s ease';
        observer.observe(el);
    });
}

// ===== Initialization =====
function init() {
    console.log('🤖 Hamza Amirni Bot - Initializing...');
    
    initializeEventListeners();
    initializeKeyboardShortcuts();
    initializeAnimations();
    
    // Focus on phone input
    elements.phoneInput.focus();
    
    console.log('✅ Initialization complete!');
}

// Start the application when DOM is ready
if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
} else {
    init();
}

// ===== Service Worker Registration (for PWA support) =====
if ('serviceWorker' in navigator) {
    window.addEventListener('load', () => {
        navigator.serviceWorker.register('/sw.js')
            .then(registration => console.log('SW registered:', registration))
            .catch(err => console.log('SW registration failed:', err));
    });
}
