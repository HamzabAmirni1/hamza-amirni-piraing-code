# 🤖 حمزة اعمرني - موقع ربط WhatsApp Bot

موقع عصري وجميل لربط حساب الواتساب مع البوت باستخدام QR Code أو Pairing Code.

![Version](https://img.shields.io/badge/version-2.0.0-blue.svg)
![License](https://img.shields.io/badge/license-MIT-green.svg)
![Node](https://img.shields.io/badge/node-%3E%3D18.0.0-brightgreen.svg)

## ✨ المميزات

- 🎨 **تصميم عصري وجذاب** مع تأثيرات Glassmorphism و Gradients
- 📱 **طريقتان للربط**: QR Code و Pairing Code
- 🌐 **دعم كامل للغة العربية** مع RTL Layout
- ⚡ **سريع ومتجاوب** على جميع الأجهزة
- 🔄 **تحديث تلقائي** لرمز QR
- 📋 **نسخ سريع** للأكواد
- 🎯 **واجهة بسيطة** وسهلة الاستخدام
- 🔐 **آمن وموثوق** باستخدام Baileys

## 🚀 التثبيت والتشغيل

### المتطلبات

- Node.js (الإصدار 18 أو أحدث)
- npm أو yarn

### خطوات التثبيت

1. **استنساخ المشروع**
```bash
git clone https://github.com/hamzaamirni/whatsapp-pairing.git
cd whatsapp-pairing
```

2. **تثبيت الحزم**
```bash
npm install
```

3. **تشغيل السيرفر**
```bash
npm start
```

أو للتطوير مع إعادة التشغيل التلقائي:
```bash
npm run dev
```

4. **فتح المتصفح**
افتح المتصفح على: `http://localhost:3000`

## 📖 طريقة الاستخدام

### طريقة 1: Pairing Code

1. أدخل رقم الواتساب الخاص بك مع رمز الدولة (مثال: 212614595078)
2. اضغط على زر "توليد كود الربط"
3. انسخ الكود الذي سيظهر
4. افتح واتساب → الأجهزة المرتبطة → ربط جهاز
5. أدخل الكود في واتساب

### طريقة 2: QR Code

1. اضغط على تبويب "رمز QR"
2. افتح واتساب → الأجهزة المرتبطة → ربط جهاز
3. امسح رمز QR الظاهر على الشاشة

## 🛠️ التقنيات المستخدمة

### Frontend
- HTML5
- CSS3 (Gradients, Animations, Glassmorphism)
- JavaScript (Vanilla)
- Font Awesome Icons
- Google Fonts (Inter)

### Backend
- Node.js
- Express.js
- @whiskeysockets/baileys (WhatsApp Web API)
- QRCode
- Pino (Logging)

## 📁 هيكل المشروع

```
hamza-piraing-code/
├── index.html          # الصفحة الرئيسية
├── style.css           # ملف التصميم
├── script.js           # JavaScript للواجهة
├── server.js           # خادم Node.js
├── package.json        # معلومات المشروع والحزم
├── .gitignore          # ملفات مستثناة من Git
├── README.md           # هذا الملف
└── sessions/           # مجلد الجلسات (يتم إنشاؤه تلقائياً)
```

## 🎨 التخصيص

### تغيير الألوان

يمكنك تعديل الألوان في ملف `style.css` من خلال متغيرات CSS:

```css
:root {
    --primary-gradient: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
    --accent-purple: #667eea;
    /* ... المزيد من الألوان */
}
```

### تغيير المنفذ (Port)

في ملف `server.js`:
```javascript
const PORT = process.env.PORT || 3000;
```

أو استخدم متغير البيئة:
```bash
PORT=8080 npm start
```

## 🔒 الأمان

- ✅ لا يتم تخزين أي بيانات شخصية
- ✅ جلسات WhatsApp محفوظة محلياً فقط
- ✅ لا يتم إرسال البيانات لأي طرف ثالث
- ✅ استخدام HTTPS موصى به للإنتاج

## 📱 روابط التواصل

- 🌐 **الموقع الرسمي**: [hamzaamirni.netlify.app](https://hamzaamirni.netlify.app)
- 🎥 **YouTube**: [@Hamzaamirni01](https://www.youtube.com/@Hamzaamirni01)
- 💬 **Telegram**: [@hamzaamirni](https://t.me/hamzaamirni)
- 📱 **WhatsApp Channel**: [القناة الرسمية](https://whatsapp.com/channel/0029ValXRoHCnA7yKopcrn1p)
- 👥 **WhatsApp Group**: [المجموعة](https://chat.whatsapp.com/DDb3fGPuZPB1flLc1BV9gJ)
- 📸 **Instagram**: 
  - [hamza_amirni_01](https://instagram.com/hamza_amirni_01)
  - [hamza_amirni_02](https://instagram.com/hamza_amirni_02)
  - [القناة](https://www.instagram.com/channel/AbbqrMVbExH_EZLD/)
- 👤 **Facebook**:
  - [البروفايل](https://www.facebook.com/6kqzuj3y4e)
  - [الصفحة الرسمية](https://www.facebook.com/profile.php?id=61564527797752)

## 🚀 النشر (Deployment)

### Render.com

1. أنشئ حساب على [Render.com](https://render.com)
2. اربط مستودع GitHub الخاص بك
3. اختر "Web Service"
4. استخدم الإعدادات التالية:
   - Build Command: `npm install`
   - Start Command: `npm start`
   - Environment: Node

### Heroku

```bash
heroku create hamza-whatsapp-pairing
git push heroku main
```

### Railway

1. أنشئ حساب على [Railway.app](https://railway.app)
2. اربط مستودع GitHub
3. سيتم النشر تلقائياً

## 🐛 الإبلاغ عن المشاكل

إذا واجهت أي مشكلة، يرجى فتح [Issue](https://github.com/hamzaamirni/whatsapp-pairing/issues) على GitHub.

## 📄 الترخيص

هذا المشروع مرخص تحت رخصة MIT - انظر ملف [LICENSE](LICENSE) للتفاصيل.

## 🙏 شكر وتقدير

- [Baileys](https://github.com/WhiskeySockets/Baileys) - WhatsApp Web API
- [Express](https://expressjs.com/) - Web Framework
- [QRCode](https://github.com/soldair/node-qrcode) - QR Code Generator

---

<div align="center">

**صنع بـ ❤️ بواسطة [حمزة اعمرني](https://github.com/hamzaamirni)**

⭐ إذا أعجبك المشروع، لا تنسى إعطائه نجمة!

</div>
