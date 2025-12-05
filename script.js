// قاعدة بيانات بسيطة لمعاملات مستوى المصدر الأساسية
const SHIP_NOISE_DATA = {
    commercial: { baseSL: 170, speedFactor: 1.5 },
    warship: { baseSL: 155, speedFactor: 1.8 },
    fishing: { baseSL: 165, speedFactor: 1.3 }
};

// الحد الأقصى المتوقع للضوضاء للتصور
const MAX_NOISE_LEVEL = 190;

/**
 * دالة لحساب السرعة بناءً على العلاقة: S = RPM / TPK
 * هذه الدالة تُحدث عرض السرعة وتستدعي حساب الضوضاء.
 * @returns {number | null} - السرعة المحسوبة أو null إذا كانت المدخلات غير صالحة.
 */
function calculateSpeed() {
    const rpm = parseFloat(document.getElementById('inputRPM').value);
    const tpk = parseFloat(document.getElementById('inputTPK').value);
    const speedDisplay = document.getElementById('calculatedSpeed');

    // التحقق من صلاحية المدخلات (أرقام وموجبة، و TPK ليست صفر)
    if (isNaN(rpm) || isNaN(tpk) || tpk <= 0 || rpm < 0) {
        speedDisplay.textContent = "-- إدخال غير صالح --";
        // عند الخطأ، يتم تحديث عرض النتائج لتوضيح المشكلة
        displayResults(null, null); 
        return null;
    }

    // المعادلة: السرعة (عقدة) = RPM / TPK
    const calculatedSpeed = rpm / tpk;
    
    // عرض السرعة المحسوبة
    speedDisplay.textContent = `${calculatedSpeed.toFixed(2)} عقدة (knot)`;
    
    // استدعاء حساب الضوضاء فوراً بعد تحديث السرعة
    calculateNoise(calculatedSpeed); 
    
    return calculatedSpeed;
}

/**
 * دالة لحساب مستوى ضوضاء المصدر (Source Level)
 * @param {number | null} precalculatedSpeed - السرعة المحسوبة من TPK/RPM (اختياري)
 */
function calculateNoise(precalculatedSpeed = null) {
    // 1. استخراج السرعة
    let currentSpeed = precalculatedSpeed;
    if (currentSpeed === null) {
        // إذا لم يتم تمرير السرعة، نحسبها الآن (للتشغيل الأولي أو عند النقر على الزر)
        currentSpeed = calculateSpeed();
    }
    
    // التحقق من صحة السرعة قبل المتابعة
    if (currentSpeed === null) {
        return; // توقف، لأن calculateSpeed أظهرت خطأ في النتائج
    }

    // 2. استخراج نوع السفينة
    const shipType = document.getElementById('shipType').value;
    const data = SHIP_NOISE_DATA[shipType];

    // 3. تطبيق نموذج ضوضاء مبسط (نفس المنطق السابق)
    const referenceSpeed = 10; 
    let noiseIncrease = (currentSpeed - referenceSpeed) * data.speedFactor;
    
    if (noiseIncrease < -5) {
        noiseIncrease = -5;
    }
    
    const calculatedSL = data.baseSL + noiseIncrease;
    
    // 4. عرض النتائج
    displayResults(calculatedSL, shipType);
}

/**
 * دالة لعرض النتائج وتحديث التصور البياني، مع معالجة حالة الخطأ
 * @param {number | null} sl - مستوى ضوضاء المصدر المحسوب
 * @param {string | null} type - نوع السفينة
 */
function displayResults(sl, type) {
    const displayElement = document.getElementById('noiseLevelDisplay');
    const noiseBar = document.getElementById('noiseBar');
    const commentElement = document.getElementById('noiseComment');

    // معالجة حالة الخطأ (sl = null)
    if (sl === null) {
        displayElement.textContent = "-- خطأ في الحساب --";
        noiseBar.style.width = '0%';
        noiseBar.style.backgroundColor = '#6c757d'; // لون رمادي للخطأ
        commentElement.innerHTML = "يرجى التأكد من إدخال قيم صالحة لـ RPM و TPK (TPK يجب أن تكون أكبر من صفر).";
        return;
    }

    // عرض القيمة الرقمية
    const roundedSL = sl.toFixed(1);
    displayElement.textContent = `${roundedSL} ديسيبل (dB re 1 µPa @ 1m)`;
    
    // تحديث التصور البياني (الشريط)
    let percentage = (sl / MAX_NOISE_LEVEL) * 100;
    if (percentage > 100) percentage = 100;

    noiseBar.style.width = `${percentage}%`;
    
    // تغيير لون الشريط بناءً على مستوى الضوضاء
    if (sl < 160) {
        noiseBar.style.backgroundColor = '#28a745'; // أخضر (هادئ)
    } else if (sl >= 160 && sl < 175) {
        noiseBar.style.backgroundColor = '#ffc107'; // أصفر (متوسط)
    } else {
        noiseBar.style.backgroundColor = '#dc3545'; // أحمر (عالي)
    }
    
    // إضافة تعليق إرشادي
    let typeName = document.querySelector(`#shipType option[value="${type}"]`).textContent.split('(')[0].trim();
    let commentText = `مستوى الضوضاء الحالي للسفينة **${typeName}**: **${sl < 160 ? 'منخفض' : sl < 175 ? 'متوسط' : 'مرتفع'}** نسبياً.`;
    
    if (sl > 180) {
        commentText += " **تحذير: هذا المستوى العالي قد يسبب ضرراً للحياة البحرية في محيط واسع!**";
    } else if (sl < 160) {
        commentText += " هذا المستوى هادئ ويعتبر جيداً بيئياً.";
    }

    commentElement.innerHTML = commentText;
}

// تشغيل الحساب الافتراضي عند تحميل الصفحة لأول مرة
window.onload = function() {
    // تشغيل السرعة أولاً، والتي ستستدعي حساب الضوضاء
    calculateSpeed(); 
    
    // إضافة مستمعي أحداث لتحديث الضوضاء عند تغيير نوع السفينة
    document.getElementById('shipType').addEventListener('change', () => calculateNoise());
};