const express = require('express');
const { default: makeWASocket, useMultiFileAuthState, DisconnectReason, fetchLatestBaileysVersion, makeCacheableSignalKeyStore, makeInMemoryStore } = require('@whiskeysockets/baileys');
const pino = require('pino');
const path = require('path');
const fs = require('fs');
const qrcode = require('qrcode');
const { Boom } = require('@hapi/boom');

// ===== Configuration =====
const PORT = process.env.PORT || 3000;
const SESSION_DIR = path.join(__dirname, 'sessions');
const PUBLIC_DIR = path.join(__dirname);

// Ensure sessions directory exists
if (!fs.existsSync(SESSION_DIR)) {
    fs.mkdirSync(SESSION_DIR, { recursive: true });
}

// ===== Express App Setup =====
const app = express();
app.use(express.json());
app.use(express.static(PUBLIC_DIR));

// ===== Global State =====
let sock = null;
let qrCodeData = null;
let pairCodeData = null;
let connectionState = 'disconnected';
let store = null;

// ===== Logger =====
const logger = pino({
    level: 'silent',
    transport: {
        target: 'pino-pretty',
        options: {
            colorize: true
        }
    }
});

// ===== WhatsApp Connection =====
async function connectToWhatsApp() {
    try {
        const { state, saveCreds } = await useMultiFileAuthState(SESSION_DIR);
        const { version } = await fetchLatestBaileysVersion();

        // Initialize store
        store = makeInMemoryStore({ logger });
        store.readFromFile(path.join(SESSION_DIR, 'store.json'));

        // Save store every 10 seconds
        setInterval(() => {
            store.writeToFile(path.join(SESSION_DIR, 'store.json'));
        }, 10_000);

        sock = makeWASocket({
            version,
            logger,
            printQRInTerminal: false,
            auth: {
                creds: state.creds,
                keys: makeCacheableSignalKeyStore(state.keys, logger),
            },
            browser: ['Hamza Amirni Bot', 'Chrome', '120.0.0'],
            markOnlineOnConnect: true,
            generateHighQualityLinkPreview: true,
            getMessage: async (key) => {
                if (store) {
                    const msg = await store.loadMessage(key.remoteJid, key.id);
                    return msg?.message || undefined;
                }
                return undefined;
            }
        });

        // Bind store to socket
        if (store) {
            store.bind(sock.ev);
        }

        // ===== Event Handlers =====
        sock.ev.on('connection.update', async (update) => {
            const { connection, lastDisconnect, qr } = update;

            // Handle QR Code
            if (qr) {
                try {
                    qrCodeData = await qrcode.toDataURL(qr);
                    console.log('📱 QR Code generated');
                } catch (err) {
                    console.error('Error generating QR code:', err);
                }
            }

            // Handle connection state
            if (connection === 'close') {
                const shouldReconnect = (lastDisconnect?.error instanceof Boom)
                    ? lastDisconnect.error.output.statusCode !== DisconnectReason.loggedOut
                    : true;

                console.log('❌ Connection closed. Reconnecting:', shouldReconnect);
                connectionState = 'disconnected';
                qrCodeData = null;

                if (shouldReconnect) {
                    setTimeout(() => connectToWhatsApp(), 3000);
                }
            } else if (connection === 'open') {
                console.log('✅ Connected to WhatsApp successfully!');
                connectionState = 'connected';
                qrCodeData = null;

                // Send success notification to owner
                const ownerNumber = '212614595078@s.whatsapp.net';
                try {
                    await sock.sendMessage(ownerNumber, {
                        text: '✅ *تم الاتصال بنجاح!*\n\n🤖 بوت حمزة اعمرني جاهز للعمل\n⏰ ' + new Date().toLocaleString('ar-MA', { timeZone: 'Africa/Casablanca' }),
                    });
                } catch (err) {
                    console.error('Error sending notification:', err);
                }
            } else if (connection === 'connecting') {
                console.log('🔄 Connecting to WhatsApp...');
                connectionState = 'connecting';
            }
        });

        sock.ev.on('creds.update', saveCreds);

        sock.ev.on('messages.upsert', async ({ messages, type }) => {
            if (type !== 'notify') return;

            const msg = messages[0];
            if (!msg.message) return;

            console.log('📨 New message received:', msg.key.remoteJid);
        });

    } catch (error) {
        console.error('❌ Error connecting to WhatsApp:', error);
        setTimeout(() => connectToWhatsApp(), 5000);
    }
}

// ===== API Routes =====

// Health check
app.get('/api/health', (req, res) => {
    res.json({
        success: true,
        status: connectionState,
        timestamp: new Date().toISOString()
    });
});

// Get QR Code
app.get('/api/qr-code', async (req, res) => {
    try {
        if (connectionState === 'connected') {
            return res.json({
                success: false,
                message: 'البوت متصل بالفعل'
            });
        }

        if (!qrCodeData) {
            // Trigger new connection if not connecting
            if (connectionState === 'disconnected') {
                connectToWhatsApp();
            }

            // Wait for QR code to be generated
            let attempts = 0;
            while (!qrCodeData && attempts < 20) {
                await new Promise(resolve => setTimeout(resolve, 500));
                attempts++;
            }
        }

        if (qrCodeData) {
            res.json({
                success: true,
                qr: qrCodeData
            });
        } else {
            res.json({
                success: false,
                message: 'فشل في توليد رمز QR. حاول مرة أخرى.'
            });
        }
    } catch (error) {
        console.error('Error in /api/qr-code:', error);
        res.status(500).json({
            success: false,
            message: 'حدث خطأ في الخادم'
        });
    }
});

// Generate Pair Code
app.post('/api/pair-code', async (req, res) => {
    try {
        const { phone } = req.body;

        if (!phone) {
            return res.status(400).json({
                success: false,
                message: 'رقم الهاتف مطلوب'
            });
        }

        // Validate phone number
        const cleanPhone = phone.replace(/\D/g, '');
        if (cleanPhone.length < 10 || cleanPhone.length > 15) {
            return res.status(400).json({
                success: false,
                message: 'رقم الهاتف غير صحيح'
            });
        }

        if (connectionState === 'connected') {
            return res.json({
                success: false,
                message: 'البوت متصل بالفعل'
            });
        }

        // Request pairing code
        if (!sock || connectionState === 'disconnected') {
            // Initialize new connection for pairing
            const { state, saveCreds } = await useMultiFileAuthState(SESSION_DIR);
            const { version } = await fetchLatestBaileysVersion();

            sock = makeWASocket({
                version,
                logger,
                printQRInTerminal: false,
                auth: {
                    creds: state.creds,
                    keys: makeCacheableSignalKeyStore(state.keys, logger),
                },
                browser: ['Hamza Amirni Bot', 'Chrome', '120.0.0'],
            });

            sock.ev.on('creds.update', saveCreds);
        }

        // Request pairing code
        const code = await sock.requestPairingCode(cleanPhone);

        res.json({
            success: true,
            code: code,
            message: 'تم توليد الكود بنجاح'
        });

        console.log(`📱 Pairing code generated for ${cleanPhone}: ${code}`);

    } catch (error) {
        console.error('Error in /api/pair-code:', error);
        res.status(500).json({
            success: false,
            message: 'حدث خطأ أثناء توليد الكود'
        });
    }
});

// Delete session (logout)
app.post('/api/logout', async (req, res) => {
    try {
        if (sock) {
            await sock.logout();
        }

        // Delete session files
        if (fs.existsSync(SESSION_DIR)) {
            fs.rmSync(SESSION_DIR, { recursive: true, force: true });
            fs.mkdirSync(SESSION_DIR, { recursive: true });
        }

        connectionState = 'disconnected';
        qrCodeData = null;
        sock = null;

        res.json({
            success: true,
            message: 'تم تسجيل الخروج بنجاح'
        });

        console.log('🚪 Logged out successfully');
    } catch (error) {
        console.error('Error in /api/logout:', error);
        res.status(500).json({
            success: false,
            message: 'حدث خطأ أثناء تسجيل الخروج'
        });
    }
});

// Serve index.html for root
app.get('/', (req, res) => {
    res.sendFile(path.join(PUBLIC_DIR, 'index.html'));
});

// ===== Start Server =====
app.listen(PORT, () => {
    console.log('╔════════════════════════════════════════╗');
    console.log('║   🤖 Hamza Amirni WhatsApp Bot        ║');
    console.log('║   📱 Pairing Code Server               ║');
    console.log('╚════════════════════════════════════════╝');
    console.log(`\n🌐 Server running on: http://localhost:${PORT}`);
    console.log(`📅 Started at: ${new Date().toLocaleString('ar-MA')}\n`);

    // Auto-connect to WhatsApp
    console.log('🔄 Initializing WhatsApp connection...\n');
    connectToWhatsApp();
});

// ===== Graceful Shutdown =====
process.on('SIGINT', async () => {
    console.log('\n\n🛑 Shutting down gracefully...');

    if (store) {
        store.writeToFile(path.join(SESSION_DIR, 'store.json'));
    }

    if (sock) {
        await sock.end();
    }

    process.exit(0);
});

process.on('uncaughtException', (err) => {
    console.error('❌ Uncaught Exception:', err);
});

process.on('unhandledRejection', (err) => {
    console.error('❌ Unhandled Rejection:', err);
});
