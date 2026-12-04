import type { ShippingCity } from '../types/commerce';

export interface EgyptGovernorateTemplate {
  id: string;
  governorateAr: string;
  governorateEn: string;
  defaultFeePiasters: number;
  estimatedDaysAr: string;
  estimatedDaysEn: string;
  centers: ShippingCity[];
}

const c = (nameAr: string, nameEn: string, areas: string[] = []): ShippingCity => ({
  nameAr,
  nameEn,
  areas,
  active: true,
});

export const EGYPT_GOVERNORATES: EgyptGovernorateTemplate[] = [
  {
    id: 'zone-cairo',
    governorateAr: 'القاهرة',
    governorateEn: 'Cairo',
    defaultFeePiasters: 7500,
    estimatedDaysAr: '١–٢ يوم عمل',
    estimatedDaysEn: '1–2 Business Days',
    centers: [
      c('الزمالك', 'Zamalek', ['شارع البرازيل', '26 يوليو', 'الجزيرة']),
      c('المعادي', 'Maadi', ['دجلة', 'سرايات المعادي', 'زهراء المعادي']),
      c('القاهرة الجديدة', 'New Cairo', ['التجمع الخامس', 'الرحاب', 'مدينتي', 'التجمع الأول']),
      c('مصر الجديدة', 'Heliopolis', ['الكوربة', 'الميرغني', 'شيراتون']),
      c('مدينة نصر', 'Nasr City', ['عباس العقاد', 'مكرم عبيد', 'الحي السابع']),
      c('وسط البلد', 'Downtown', ['التحرير', 'طلعت حرب', 'عابدين']),
      c('شبرا', 'Shoubra', ['شبرا مصر', 'روض الفرج', 'الساحل']),
      c('حلوان', 'Helwan', ['حدائق حلوان', 'المعصرة', 'التبين']),
      c('المقطم', 'Mokattam', ['الهضبة العليا', 'الهضبة الوسطى']),
      c('عين شمس والمطرية', 'Ain Shams & Matariya', ['عين شمس', 'المطرية', 'حلمية الزيتون']),
      c('المرج والسلام', 'El Marg & El Salam', ['المرج', 'مدينة السلام', 'النهضة']),
      c('الشروق وبدر والعاصمة الإدارية', 'Shorouk, Badr & New Capital', ['مدينة الشروق', 'مدينة بدر', 'العاصمة الإدارية']),
    ],
  },
  {
    id: 'zone-giza',
    governorateAr: 'الجيزة',
    governorateEn: 'Giza',
    defaultFeePiasters: 8000,
    estimatedDaysAr: '١–٢ يوم عمل',
    estimatedDaysEn: '1–2 Business Days',
    centers: [
      c('الشيخ زايد', 'Sheikh Zayed', ['بيفرلي هيلز', 'أركان', 'الحي الأول']),
      c('٦ أكتوبر', '6th of October', ['غرب سوميد', 'المتميز', 'حدائق أكتوبر']),
      c('المهندسين', 'Mohandessin', ['جامعة الدول', 'سوريا', 'البطل أحمد عبد العزيز']),
      c('الدقي', 'Dokki', ['المساحة', 'ميدان الجلاء']),
      c('الهرم وفيصل', 'Haram & Faisal', ['المريوطية', 'حدائق الأهرام', 'الطوابق']),
      c('العمرانية والطالبية', 'Omraniya & Talbiya', ['العمرانية', 'الطالبية']),
      c('إمبابة والوراق', 'Imbaba & Warraq', ['إمبابة', 'الوراق']),
      c('كرداسة وأوسيم', 'Kerdasa & Oseem', ['كرداسة', 'أوسيم', 'منشأة القناطر']),
      c('الحوامدية والبدرشين', 'Hawamdia & Badrasheen', ['الحوامدية', 'البدرشين', 'أبو النمرس']),
      c('العياط والصف وأطفيح', 'Ayat, El Saf & Atfeeh', ['العياط', 'الصف', 'أطفيح']),
    ],
  },
  {
    id: 'zone-alexandria',
    governorateAr: 'الإسكندرية',
    governorateEn: 'Alexandria',
    defaultFeePiasters: 9500,
    estimatedDaysAr: '٢–٣ أيام عمل',
    estimatedDaysEn: '2–3 Business Days',
    centers: [
      c('سموحة', 'Smouha', ['فوزي معاذ', 'المجمع النظري']),
      c('كفر عبده ورشدي', 'Kafr Abdo & Roushdy', ['شارع سانت جيني', 'رشدي']),
      c('سان ستيفانو وجليم', 'San Stefano & Gleem', ['الكورنيش', 'زيزينيا', 'جليم']),
      c('سيدي جابر وسبورتنج', 'Sidi Gaber & Sporting', ['سيدي جابر', 'الإبراهيمية']),
      c('المنتزه والمندرة', 'Montaza & Mandara', ['سيدي بشر', 'ميامي', 'المعمورة']),
      c('الرمل وفيكتوريا', 'El Raml & Victoria', ['باكوس', 'جناكليس', 'لوران']),
      c('محرم بك والمنشية', 'Moharam Bek & Mansheya', ['محرم بك', 'بحري', 'كرموز']),
      c('العجمي والدخيلة', 'Agami & Dekheila', ['الهانوفيل', 'البيطاش']),
      c('برج العرب والعامرية', 'Borg El Arab & Amreya', ['برج العرب الجديدة', 'العامرية']),
    ],
  },
  {
    id: 'zone-qalyubia',
    governorateAr: 'القليوبية',
    governorateEn: 'Qalyubia',
    defaultFeePiasters: 9000,
    estimatedDaysAr: '١–٣ أيام عمل',
    estimatedDaysEn: '1–3 Business Days',
    centers: [
      c('بنها', 'Benha', ['الفلل', 'أتريب', 'الأهرام']),
      c('شبرا الخيمة', 'Shubra El-Kheima', ['بيجام', 'بهتيم', 'المؤسسة']),
      c('العبور', 'Obour City', ['الحي الأول', 'الحي التاسع']),
      c('قليوب والقناطر الخيرية', 'Qalyub & El Qanater', ['قليوب', 'القناطر الخيرية']),
      c('الخانكة والخصوص', 'El Khanka & El Khosos', ['الخانكة', 'الخصوص', 'أبو زعبل']),
      c('طوخ وقها', 'Toukh & Qaha', ['طوخ', 'قها']),
      c('شبين القناطر وكفر شكر', 'Shibin El-Qanater & Kafr Shukr', ['شبين القناطر', 'كفر شكر']),
    ],
  },
  {
    id: 'zone-dakahlia',
    governorateAr: 'الدقهلية',
    governorateEn: 'Dakahlia',
    defaultFeePiasters: 11000,
    estimatedDaysAr: '٢–٣ أيام عمل',
    estimatedDaysEn: '2–3 Business Days',
    centers: [
      c('المنصورة', 'Mansoura', ['توريل', 'المشاية', 'حي الجامعة']),
      c('طلخا ونبروه', 'Talkha & Nabaroh', ['طلخا', 'نبروه']),
      c('ميت غمر', 'Mit Ghamr', ['وسط المدينة', 'دقادوس']),
      c('السنبلاوين وتمي الأمديد', 'El Sinbillawain', ['السنبلاوين', 'تمي الأمديد']),
      c('بلقاس وجمصة', 'Belqas & Gamasa', ['بلقاس', 'جمصة']),
      c('شربين ودكرنس', 'Sherbin & Dekernes', ['شربين', 'دكرنس']),
      c('المنزلة والمطرية والجمالية', 'El Manzala & El Matariya', ['المنزلة', 'المطرية', 'ميت سلسيل']),
      c('أجا وبني عبيد ومنية النصر', 'Aga & Bani Ebeid', ['أجا', 'بني عبيد', 'منية النصر']),
    ],
  },
  {
    id: 'zone-sharkia',
    governorateAr: 'الشرقية',
    governorateEn: 'Sharkia',
    defaultFeePiasters: 10500,
    estimatedDaysAr: '٢–٣ أيام عمل',
    estimatedDaysEn: '2–3 Business Days',
    centers: [
      c('الزقازيق', 'Zagazig', ['القومية', 'فلل الجامعة', 'الغشام']),
      c('العاشر من رمضان', '10th of Ramadan', ['الأردنية', 'المجاورات']),
      c('بلبيس ومشتول السوق', 'Belbeis & Mashtool El-Souk', ['بلبيس', 'مشتول السوق']),
      c('منيا القمح', 'Minya El-Qamh', ['وسط المدينة']),
      c('فاقوس وأبو حماد', 'Faqous & Abu Hammad', ['فاقوس', 'أبو حماد', 'التل الكبير']),
      c('أبو كبير وههيا والإبراهيمية', 'Abu Kebir & Hehia', ['أبو كبير', 'ههيا', 'الإبراهيمية']),
      c('الحسينية وكفر صقر وديرب نجم', 'El Husseiniya & Diarb Negm', ['الحسينية', 'كفر صقر', 'ديرب نجم']),
    ],
  },
  {
    id: 'zone-gharbia',
    governorateAr: 'الغربية',
    governorateEn: 'Gharbia',
    defaultFeePiasters: 10500,
    estimatedDaysAr: '٢–٣ أيام عمل',
    estimatedDaysEn: '2–3 Business Days',
    centers: [
      c('طنطا', 'Tanta', ['الاستاد', 'شارع البحر', 'المعتصم']),
      c('المحلة الكبرى', 'El Mahalla El Kubra', ['السبع بنات', 'الشون', 'المشحمة']),
      c('كفر الزيات وبسيون', 'Kafr El-Zayat & Basyoun', ['كفر الزيات', 'بسيون']),
      c('زفتى والسنطة', 'Zefta & El Santa', ['زفتى', 'السنطة']),
      c('سمنود وقطور', 'Samanoud & Qutour', ['سمنود', 'قطور']),
    ],
  },
  {
    id: 'zone-menoufia',
    governorateAr: 'المنوفية',
    governorateEn: 'Menoufia',
    defaultFeePiasters: 10500,
    estimatedDaysAr: '٢–٣ أيام عمل',
    estimatedDaysEn: '2–3 Business Days',
    centers: [
      c('شبين الكوم', 'Shibin El-Kom', ['الحي الغربي', 'البر الشرقي']),
      c('مدينة السادات', 'Sadat City', ['المنطقة السكنية', 'المنطقة الصناعية']),
      c('منوف وسرس الليان', 'Menouf & Sirs El-Layan', ['منوف', 'سرس الليان']),
      c('أشمون والباجور', 'Ashmoun & El Bagour', ['أشمون', 'الباجور']),
      c('قويسنا وبركة السبع وتلا والشهداء', 'Quesna, Berket El Sabaa & Tala', ['قويسنا', 'بركة السبع', 'تلا', 'الشهداء']),
    ],
  },
  {
    id: 'zone-beheira',
    governorateAr: 'البحيرة',
    governorateEn: 'Beheira',
    defaultFeePiasters: 11000,
    estimatedDaysAr: '٢–٤ أيام عمل',
    estimatedDaysEn: '2–4 Business Days',
    centers: [
      c('دمنهور', 'Damanhour', ['أفلاقة', 'شبرا', 'أبو الريش']),
      c('كفر الدوار', 'Kafr El-Dawar', ['الحدائق', 'سيدي شحاتة']),
      c('إيتاي البارود وشبراخيت', 'Itay El-Baroud & Shubrakhit', ['إيتاي البارود', 'شبراخيت']),
      c('كوم حمادة والدلنجات', 'Kom Hamada & Delengat', ['كوم حمادة', 'الدلنجات']),
      c('رشيد وإدكو وأبو المطامير', 'Rashid, Edko & Abu El-Matamir', ['رشيد', 'إدكو', 'أبو المطامير']),
      c('وادي النطرون والنوبارية وحوش عيسى', 'Wadi El Natrun & Nubariya', ['وادي النطرون', 'النوبارية', 'حوش عيسى']),
    ],
  },
  {
    id: 'zone-kafrelsheikh',
    governorateAr: 'كفر الشيخ',
    governorateEn: 'Kafr El-Sheikh',
    defaultFeePiasters: 11000,
    estimatedDaysAr: '٢–٤ أيام عمل',
    estimatedDaysEn: '2–4 Business Days',
    centers: [
      c('كفر الشيخ', 'Kafr El-Sheikh', ['حي شرق', 'حي غرب', 'تقسيم 2']),
      c('دسوق وفوه ومطوبس', 'Desouk, Fowa & Metoubes', ['دسوق', 'فوه', 'مطوبس']),
      c('بلطيم والبرلس والحامول', 'Baltim, Burullus & El Hamoul', ['بلطيم', 'الحامول', 'بيلا']),
      c('قلين وسيدي سالم والرياض', 'Qellin & Sidi Salem', ['قلين', 'سيدي سالم', 'الرياض']),
    ],
  },
  {
    id: 'zone-damietta',
    governorateAr: 'دمياط',
    governorateEn: 'Damietta',
    defaultFeePiasters: 11000,
    estimatedDaysAr: '٢–٤ أيام عمل',
    estimatedDaysEn: '2–4 Business Days',
    centers: [
      c('دمياط', 'Damietta', ['الكورنيش', 'ميدان الساعة']),
      c('دمياط الجديدة', 'New Damietta', ['الحي الأول', 'الحي المركزي']),
      c('رأس البر وعزبة البرج', 'Ras El-Bar & Ezbet El-Borg', ['رأس البر', 'عزبة البرج']),
      c('فارسكور والزرقا وكفر سعد', 'Faraskour, El Zarqa & Kafr Saad', ['فارسكور', 'الزرقا', 'كفر سعد']),
    ],
  },
  {
    id: 'zone-portsaid',
    governorateAr: 'بورسعيد',
    governorateEn: 'Port Said',
    defaultFeePiasters: 11000,
    estimatedDaysAr: '٢–٣ أيام عمل',
    estimatedDaysEn: '2–3 Business Days',
    centers: [
      c('حي الشرق والزهور', 'El Sharq & El Zohour', ['حي الشرق', 'العرب', 'المناخ']),
      c('بورفؤاد', 'Port Fouad', ['بورفؤاد', 'فيلات الهيئة']),
      c('الضواحي والجنوب', 'El Dawahy & El Ganoub', ['الضواحي', 'الجنوب']),
    ],
  },
  {
    id: 'zone-ismailia',
    governorateAr: 'الإسماعيلية',
    governorateEn: 'Ismailia',
    defaultFeePiasters: 10500,
    estimatedDaysAr: '٢–٣ أيام عمل',
    estimatedDaysEn: '2–3 Business Days',
    centers: [
      c('الإسماعيلية (أول وثان وثالث)', 'Ismailia City', ['الشيخ زايد', 'الطريق الدائري', 'السلطان حسين']),
      c('فايد وأبو صوير والقصاصين', 'Fayed, Abu Suweir & Qassasin', ['فايد', 'أبو صوير', 'القصاصين']),
      c('التل الكبير والقنطرة', 'El Tal El Kebir & El Qantara', ['التل الكبير', 'القنطرة شرق', 'القنطرة غرب']),
    ],
  },
  {
    id: 'zone-suez',
    governorateAr: 'السويس',
    governorateEn: 'Suez',
    defaultFeePiasters: 10500,
    estimatedDaysAr: '٢–٣ أيام عمل',
    estimatedDaysEn: '2–3 Business Days',
    centers: [
      c('حي السويس والأربعين', 'Suez & El Arbaeen', ['السويس', 'الأربعين']),
      c('حي فيصل وعتاقة', 'Faisal & Ataka', ['فيصل', 'السلام', 'عتاقة']),
      c('الجناين والعين السخنة', 'El Ganayen & Ain Sokhna', ['الجناين', 'العين السخنة']),
    ],
  },
  {
    id: 'zone-fayoum',
    governorateAr: 'الفيوم',
    governorateEn: 'Fayoum',
    defaultFeePiasters: 11500,
    estimatedDaysAr: '٢–٤ أيام عمل',
    estimatedDaysEn: '2–4 Business Days',
    centers: [
      c('الفيوم', 'Fayoum City', ['المسلة', 'دلة', 'لطف الله']),
      c('سنورس وطامية', 'Sennoures & Tamiya', ['سنورس', 'طامية']),
      c('إطسا وأبشواي ويوسف الصديق', 'Itsa, Ibshaway & Yousef El Seddik', ['إطسا', 'أبشواي', 'يوسف الصديق']),
    ],
  },
  {
    id: 'zone-benisuef',
    governorateAr: 'بني سويف',
    governorateEn: 'Beni Suef',
    defaultFeePiasters: 11500,
    estimatedDaysAr: '٢–٤ أيام عمل',
    estimatedDaysEn: '2–4 Business Days',
    centers: [
      c('بني سويف وبني سويف الجديدة', 'Beni Suef City', ['مقبل', 'الكورنيش', 'شرق النيل']),
      c('الواسطى وناصر', 'El Wasta & Nasser', ['الواسطى', 'ناصر']),
      c('ببا وإهناسيا والفشن وسمسطا', 'Beba, Ehnasia, El Fashn & Somosta', ['ببا', 'إهناسيا', 'الفشن', 'سمسطا']),
    ],
  },
  {
    id: 'zone-minya',
    governorateAr: 'المنيا',
    governorateEn: 'Minya',
    defaultFeePiasters: 12500,
    estimatedDaysAr: '٣–٤ أيام عمل',
    estimatedDaysEn: '3–4 Business Days',
    centers: [
      c('المنيا والمنيا الجديدة', 'Minya City', ['أرض سلطان', 'طه حسين', 'المنيا الجديدة']),
      c('ملوي وديرمواس وأبو قرقاص', 'Mallawi, Deir Mawas & Abu Qurqas', ['ملوي', 'ديرمواس', 'أبو قرقاص']),
      c('سمالوط ومطاي وبني مزار ومغاغة والعدوة', 'Samalut, Bani Mazar & Maghagha', ['سمالوط', 'مطاي', 'بني مزار', 'مغاغة', 'العدوة']),
    ],
  },
  {
    id: 'zone-assiut',
    governorateAr: 'أسيوط',
    governorateEn: 'Assiut',
    defaultFeePiasters: 13000,
    estimatedDaysAr: '٣–٥ أيام عمل',
    estimatedDaysEn: '3–5 Business Days',
    centers: [
      c('أسيوط وأسيوط الجديدة', 'Assiut City', ['الجمهورية', 'النميس', 'أسيوط الجديدة']),
      c('ديروط والقوصية ومنفلوط', 'Dairut, El Qusiya & Manfalut', ['ديروط', 'القوصية', 'منفلوط']),
      c('أبوتيج وصدفا والغنايم', 'Abu Tig, Sedfa & El Ghanaim', ['أبوتيج', 'صدفا', 'الغنايم']),
      c('أبنوب والفتح والبداري وساحل سليم', 'Abnoub, El Fath & El Badari', ['أبنوب', 'الفتح', 'البداري', 'ساحل سليم']),
    ],
  },
  {
    id: 'zone-sohag',
    governorateAr: 'سوهاج',
    governorateEn: 'Sohag',
    defaultFeePiasters: 13500,
    estimatedDaysAr: '٣–٥ أيام عمل',
    estimatedDaysEn: '3–5 Business Days',
    centers: [
      c('سوهاج وسوهاج الجديدة', 'Sohag City', ['مدينة ناصر', 'شارع الجمهورية', 'سوهاج الجديدة']),
      c('أخميم وساقلتة والمراغة', 'Akhmim, Saqultah & El Maragha', ['أخميم', 'ساقلتة', 'المراغة']),
      c('طما وطهطا وجهينة', 'Tama, Tahta & Juhayna', ['طما', 'طهطا', 'جهينة']),
      c('جرجا والبلينا والمنشاة ودار السلام', 'Girga, El Balyana & El Manshah', ['جرجا', 'البلينا', 'المنشاة', 'دار السلام']),
    ],
  },
  {
    id: 'zone-qena',
    governorateAr: 'قنا',
    governorateEn: 'Qena',
    defaultFeePiasters: 14000,
    estimatedDaysAr: '٣–٥ أيام عمل',
    estimatedDaysEn: '3–5 Business Days',
    centers: [
      c('قنا وقنا الجديدة', 'Qena City', ['وسط المدينة', 'قنا الجديدة']),
      c('نجع حمادي وأبوتشت وفرشوط', 'Nag Hammadi, Abu Tesht & Farshout', ['نجع حمادي', 'أبوتشت', 'فرشوط']),
      c('دشنا والوقف', 'Deshna & El Waqf', ['دشنا', 'الوقف']),
      c('قوص ونقادة وقفط', 'Qus, Naqada & Qift', ['قوص', 'نقادة', 'قفط']),
    ],
  },
  {
    id: 'zone-luxor',
    governorateAr: 'الأقصر',
    governorateEn: 'Luxor',
    defaultFeePiasters: 14000,
    estimatedDaysAr: '٣–٥ أيام عمل',
    estimatedDaysEn: '3–5 Business Days',
    centers: [
      c('الأقصر وطيبة الجديدة', 'Luxor City', ['وسط المدينة', 'الكورنيش', 'طيبة الجديدة']),
      c('القرنة والبياضية والزينية', 'Qurna, Bayadiya & Zeiniya', ['القرنة', 'البياضية', 'الزينية']),
      c('إسنا وأرمنت والطود', 'Esna, Armant & El Tod', ['إسنا', 'أرمنت', 'الطود']),
    ],
  },
  {
    id: 'zone-aswan',
    governorateAr: 'أسوان',
    governorateEn: 'Aswan',
    defaultFeePiasters: 14500,
    estimatedDaysAr: '٣–٥ أيام عمل',
    estimatedDaysEn: '3–5 Business Days',
    centers: [
      c('أسوان وأسوان الجديدة', 'Aswan City', ['الكورنيش', 'العقاد', 'أسوان الجديدة']),
      c('دراو وكوم أمبو ونصر النوبة', 'Daraw, Kom Ombo & Nasr El Nuba', ['دراو', 'كوم أمبو', 'نصر النوبة']),
      c('إدفو وأبو سمبل', 'Edfu & Abu Simbel', ['إدفو', 'أبو سمبل']),
    ],
  },
  {
    id: 'zone-redsea',
    governorateAr: 'البحر الأحمر',
    governorateEn: 'Red Sea',
    defaultFeePiasters: 14000,
    estimatedDaysAr: '٣–٥ أيام عمل',
    estimatedDaysEn: '3–5 Business Days',
    centers: [
      c('الغردقة والجونة وسهل حشيش', 'Hurghada & El Gouna', ['الدهار', 'الممشى السياحي', 'الكوثر', 'الجونة']),
      c('سفاجا والقصير ومرسى علم', 'Safaga, El Quseir & Marsa Alam', ['سفاجا', 'القصير', 'مرسى علم']),
      c('رأس غارب وحلايب وشلاتين', 'Ras Gharib & Shalatin', ['رأس غارب', 'شلاتين']),
    ],
  },
  {
    id: 'zone-matrouh',
    governorateAr: 'مطروح',
    governorateEn: 'Matrouh',
    defaultFeePiasters: 14000,
    estimatedDaysAr: '٣–٥ أيام عمل',
    estimatedDaysEn: '3–5 Business Days',
    centers: [
      c('مرسى مطروح', 'Marsa Matrouh', ['شارع الإسكندرية', 'الكورنيش']),
      c('العلمين والساحل الشمالي', 'New Alamein & North Coast', ['العلمين الجديدة', 'سيدي عبد الرحمن', 'مارينا']),
      c('الحمام والضبعة والنجيلة وسيدي براني وسيوة', 'El Hammam, El Dabaa & Siwa', ['الحمام', 'الضبعة', 'النجيلة', 'سيدي براني', 'واحة سيوة']),
    ],
  },
  {
    id: 'zone-southsinai',
    governorateAr: 'جنوب سيناء',
    governorateEn: 'South Sinai',
    defaultFeePiasters: 14500,
    estimatedDaysAr: '٣–٥ أيام عمل',
    estimatedDaysEn: '3–5 Business Days',
    centers: [
      c('شرم الشيخ', 'Sharm El Sheikh', ['خليج نعمة', 'الهضبة', 'نبق']),
      c('دهب ونويبع وطابا', 'Dahab, Nuweiba & Taba', ['دهب', 'نويبع', 'طابا']),
      c('الطور ورأس سدر وأبو زنيمة وسانت كاترين', 'El Tor, Ras Sedr & Saint Catherine', ['الطور', 'رأس سدر', 'سانت كاترين']),
    ],
  },
  {
    id: 'zone-northsinai',
    governorateAr: 'شمال سيناء',
    governorateEn: 'North Sinai',
    defaultFeePiasters: 15000,
    estimatedDaysAr: '٤–٦ أيام عمل',
    estimatedDaysEn: '4–6 Business Days',
    centers: [
      c('العريش', 'El Arish', ['وسط المدينة', 'المساعيد']),
      c('الشيخ زويد ورفح وبئر العبد والحسنة', 'Sheikh Zuweid & Bir El Abd', ['بئر العبد', 'الشيخ زويد', 'رفح', 'الحسنة']),
    ],
  },
  {
    id: 'zone-newvalley',
    governorateAr: 'الوادي الجديد',
    governorateEn: 'New Valley',
    defaultFeePiasters: 15000,
    estimatedDaysAr: '٤–٦ أيام عمل',
    estimatedDaysEn: '4–6 Business Days',
    centers: [
      c('الخارجة وباريس', 'El Kharga & Baris', ['الخارجة', 'باريس']),
      c('الداخلة والفرافرة وبلاط', 'El Dakhla, Farafra & Balat', ['الداخلة', 'الفرافرة', 'بلاط']),
    ],
  },
];

function normalizeText(value: string): string {
  return String(value || '')
    .trim()
    .toLowerCase()
    .replace(/[أإآ]/g, 'ا')
    .replace(/ة/g, 'ه')
    .replace(/ى/g, 'ي')
    .replace(/\s+/g, ' ');
}

export function findEgyptGovernorateTemplate(
  govArOrEn: string,
): EgyptGovernorateTemplate | undefined {
  const norm = normalizeText(govArOrEn);
  if (!norm) return undefined;
  return EGYPT_GOVERNORATES.find(
    (g) =>
      g.id.toLowerCase() === norm ||
      normalizeText(g.governorateAr) === norm ||
      normalizeText(g.governorateEn) === norm ||
      normalizeText(g.governorateAr).includes(norm) ||
      normalizeText(g.governorateEn).includes(norm) ||
      norm.includes(normalizeText(g.governorateAr)) ||
      norm.includes(normalizeText(g.governorateEn)),
  );
}

/**
 * Resolves official Egyptian centers for a single governorate or legacy composite zone
 * (like "Delta & Canal" or "Upper Egypt & Red Sea").
 */
export function getDefaultCentersForZone(
  governorateAr: string,
  governorateEn: string,
): ShippingCity[] {
  const combinedNorm = `${normalizeText(governorateAr)} ${normalizeText(governorateEn)}`;
  const matchedTemplates = EGYPT_GOVERNORATES.filter(
    (g) =>
      combinedNorm.includes(normalizeText(g.governorateAr)) ||
      combinedNorm.includes(normalizeText(g.governorateEn)),
  );

  if (matchedTemplates.length === 0) {
    // Fallback sub-city keywords in composite zones
    const subKeywords: { kw: string; id: string }[] = [
      { kw: 'mansoura', id: 'zone-dakahlia' },
      { kw: 'zagazig', id: 'zone-sharkia' },
      { kw: 'tanta', id: 'zone-gharbia' },
      { kw: 'hurghada', id: 'zone-redsea' },
      { kw: 'sharm', id: 'zone-southsinai' },
    ];
    for (const item of subKeywords) {
      if (combinedNorm.includes(item.kw)) {
        const tmpl = EGYPT_GOVERNORATES.find((g) => g.id === item.id);
        if (tmpl && !matchedTemplates.includes(tmpl)) matchedTemplates.push(tmpl);
      }
    }
  }

  const dedup = new Map<string, ShippingCity>();
  for (const tmpl of matchedTemplates) {
    for (const center of tmpl.centers) {
      const key = center.nameEn.toLowerCase();
      if (!dedup.has(key)) {
        dedup.set(key, { ...center, areas: [...center.areas], active: true });
      }
    }
  }
  return Array.from(dedup.values());
}
