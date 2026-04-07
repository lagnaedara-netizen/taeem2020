// اسم النسخة المخبأة (غير الرقم ده لما تحدث ملفات التطبيق عشان يجبر المتصفح ينزل النسخة الجديدة)
const CACHE_NAME = 'smart-school-v1.0';

// قائمة بكل الملفات اللي التطبيق محتاجها عشان يشتغل أوفلاين
const ASSETS_TO_CACHE = [
    './',                  // الصفحة الرئيسية
    './index.html',        // شاشة تسجيل الدخول
    './taqeem.html',       // شاشة لوحة التحكم
    './attend.html',       // شاشة الغياب (لو عاملها في ملف منفصل)
    './manifest.json',     // ملف إعدادات التثبيت
    // لو عندك أيقونات في الفولدر ضيفها هنا، مثلاً:
    './66.png',            
    // لو حابب تخزن المكتبات الخارجية عشان تشتغل أوفلاين، ضيف روابطها:
    'https://fonts.googleapis.com/css2?family=Cairo:wght@400;600;700;800;900&display=swap',
    'https://cdnjs.cloudflare.com/ajax/libs/font-awesome/6.4.0/css/all.min.css',
    'https://cdn.sheetjs.com/xlsx-0.20.0/package/dist/xlsx.full.min.js',
    'https://cdn.jsdelivr.net/npm/chart.js'
];

// 1. حدث التثبيت (Install): بيحصل أول مرة المتصفح يشوف فيها الـ Service Worker
self.addEventListener('install', event => {
    // استنى لحد ما نفتح الخزنة (Cache) ونحط فيها كل الملفات
    event.waitUntil(
        caches.open(CACHE_NAME)
            .then(cache => {
                console.log('تم تخزين ملفات التطبيق بنجاح!');
                return cache.addAll(ASSETS_TO_CACHE);
            })
            .catch(error => {
                console.error('حدث خطأ أثناء تخزين الملفات:', error);
            })
    );
    // تفعيل الـ Service Worker فوراً بدون انتظار
    self.skipWaiting();
});

// 2. حدث التفعيل (Activate): بيحصل لما الـ Service Worker الجديد يشتغل
self.addEventListener('activate', event => {
    // مسح أي نسخ قديمة من الخزنة عشان نوفر مساحة
    event.waitUntil(
        caches.keys().then(cacheNames => {
            return Promise.all(
                cacheNames.map(cacheName => {
                    if (cacheName !== CACHE_NAME) {
                        console.log('مسح نسخة قديمة من الكاش:', cacheName);
                        return caches.delete(cacheName);
                    }
                })
            );
        })
    );
    // سيطرة الـ Service Worker على كل الصفحات المفتوحة حالياً
    self.clients.claim();
});

// 3. حدث جلب البيانات (Fetch): ده اللي بيعترض أي طلب إنترنت (زي فتح صفحة جديدة أو تحميل صورة)
self.addEventListener('fetch', event => {
    // استراتيجية: Cache First, then Network (الخزنة أولاً، ولو مش موجودة هات من النت)
    event.respondWith(
        caches.match(event.request)
            .then(cachedResponse => {
                // لو الملف موجود في الخزنة (أوفلاين)، رجعه فوراً
                if (cachedResponse) {
                    return cachedResponse;
                }
                
                // لو مش موجود، حاول تجيبه من النت
                return fetch(event.request).then(networkResponse => {
                    // لو الطلب نجح وكان سليم، ممكن نخزنه للمستقبل (اختياري)
                    if (networkResponse && networkResponse.status === 200 && networkResponse.type === 'basic') {
                        const responseToCache = networkResponse.clone();
                        caches.open(CACHE_NAME).then(cache => {
                            cache.put(event.request, responseToCache);
                        });
                    }
                    return networkResponse;
                }).catch(error => {
                    // لو فشل يجيب من النت (ومفيش نت)، والملف مش في الخزنة
                    console.log('أنت أوفلاين والملف غير متوفر:', event.request.url);
                    // ممكن هنا تعرض صفحة خطأ مخصصة للأوفلاين لو تحب
                });
            })
    );
});
