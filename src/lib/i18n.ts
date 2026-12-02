export const languageNames = [
  ["en", "English"], ["my", "မြန်မာ"], ["zh", "中文"], ["th", "ไทย"], ["lo", "ລາວ"],
  ["vi", "Tiếng Việt"], ["ja", "日本語"], ["ko", "한국어"], ["es", "Español"], ["fr", "Français"],
  ["ar", "العربية"], ["hi", "हिन्दी"], ["ru", "Русский"],
] as const;

const translations: Record<string, Record<string, string>> = {
  my: { Home: "ပင်မ", "My Shop": "ကျွန်ုပ်၏ဆိုင်", Orders: "အော်ဒါများ", Records: "မှတ်တမ်းများ", Wallet: "ပိုက်ဆံအိတ်", Search: "ရှာဖွေရန်", "Add to shop": "ဆိုင်သို့တင်သွင်းရန်", "Customer service": "ဖောက်သည်ဝန်ဆောင်မှု", "Available balance": "အသုံးပြုနိုင်သောလက်ကျန်", "In order": "အော်ဒါတွင်ရှိသည်" },
  zh: { Home: "首页", "My Shop": "我的店铺", Orders: "订单", Records: "记录", Wallet: "钱包", Search: "搜索", "Add to shop": "添加到店铺", "Customer service": "客户服务", "Available balance": "可用余额", "In order": "订单冻结" },
  th: { Home: "หน้าหลัก", "My Shop": "ร้านค้าของฉัน", Orders: "คำสั่งซื้อ", Records: "ประวัติ", Wallet: "กระเป๋าเงิน", Search: "ค้นหา", "Add to shop": "เพิ่มไปยังร้าน", "Customer service": "บริการลูกค้า" },
  lo: { Home: "ໜ້າຫຼັກ", "My Shop": "ຮ້ານຂອງຂ້ອຍ", Orders: "ຄໍາສັ່ງຊື້", Records: "ບັນທຶກ", Wallet: "ກະເປົາເງິນ", Search: "ຄົ້ນຫາ" },
  vi: { Home: "Trang chủ", "My Shop": "Cửa hàng", Orders: "Đơn hàng", Records: "Lịch sử", Wallet: "Ví tiền", Search: "Tìm kiếm", "Add to shop": "Thêm vào cửa hàng", "Customer service": "Hỗ trợ khách hàng" },
  ja: { Home: "ホーム", "My Shop": "マイショップ", Orders: "注文", Records: "履歴", Wallet: "ウォレット", Search: "検索", "Add to shop": "ショップに追加", "Customer service": "カスタマーサービス" },
  ko: { Home: "홈", "My Shop": "내 상점", Orders: "주문", Records: "기록", Wallet: "지갑", Search: "검색", "Add to shop": "내 상점에 추가", "Customer service": "고객 서비스" },
  es: { Home: "Inicio", "My Shop": "Mi tienda", Orders: "Pedidos", Records: "Registros", Wallet: "Billetera", Search: "Buscar", "Add to shop": "Añadir a mi tienda", "Customer service": "Atención al cliente" },
  fr: { Home: "Accueil", "My Shop": "Ma boutique", Orders: "Commandes", Records: "Historique", Wallet: "Portefeuille", Search: "Rechercher", "Add to shop": "Ajouter à ma boutique", "Customer service": "Service client" },
  ar: { Home: "الرئيسية", "My Shop": "متجري", Orders: "الطلبات", Records: "السجلات", Wallet: "المحفظة", Search: "بحث", "Add to shop": "أضف إلى متجري", "Customer service": "خدمة العملاء" },
  hi: { Home: "होम", "My Shop": "मेरी दुकान", Orders: "ऑर्डर", Records: "रिकॉर्ड", Wallet: "वॉलेट", Search: "खोजें", "Add to shop": "दुकान में जोड़ें", "Customer service": "ग्राहक सेवा" },
  ru: { Home: "Главная", "My Shop": "Мой магазин", Orders: "Заказы", Records: "История", Wallet: "Кошелёк", Search: "Поиск", "Add to shop": "Добавить в магазин", "Customer service": "Поддержка" },
};

export function translate(language: string, value: string) {
  return translations[language]?.[value] ?? value;
}
