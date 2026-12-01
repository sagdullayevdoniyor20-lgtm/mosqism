from openpyxl import Workbook
from openpyxl.styles import Font, PatternFill, Alignment, Border, Side
from openpyxl.worksheet.datavalidation import DataValidation
import sys

OUT = sys.argv[1]
wb = Workbook()
wb.remove(wb.active)

HEAD_FILL = PatternFill("solid", fgColor="1F2937")
HEAD_FONT = Font(bold=True, color="FFFFFF")
SEC_FILL = PatternFill("solid", fgColor="FDE68A")
thin = Side(style="thin", color="D1D5DB")
BORDER = Border(left=thin, right=thin, top=thin, bottom=thin)
WRAP = Alignment(wrap_text=True, vertical="top")


def sheet(name, headers, widths, rows, status_col=None, status_vals=None):
    ws = wb.create_sheet(name)
    ws.append(headers)
    for c in ws[1]:
        c.fill, c.font, c.alignment, c.border = HEAD_FILL, HEAD_FONT, WRAP, BORDER
    for r in rows:
        if isinstance(r, str):  # section row
            ws.append([r])
            row = ws.max_row
            ws.merge_cells(start_row=row, start_column=1, end_row=row, end_column=len(headers))
            cell = ws.cell(row, 1)
            cell.fill, cell.font = SEC_FILL, Font(bold=True)
            continue
        ws.append(list(r))
        for c in ws[ws.max_row]:
            c.alignment, c.border = WRAP, BORDER
    for i, w in enumerate(widths, 1):
        ws.column_dimensions[chr(64 + i)].width = w
    ws.freeze_panes = "A2"
    if status_col:
        dv = DataValidation(type="list", formula1='"' + ",".join(status_vals) + '"', allow_blank=True)
        ws.add_data_validation(dv)
        dv.add(f"{status_col}2:{status_col}500")
    return ws


# 1. Umumiy
sheet("Umumiy", ["Bo'lim", "Mazmuni"], [28, 100], [
    ("Loyiha", "Avto ehtiyot qismlar marketpleysi — mashinaga MOSLIK bo'yicha qidiruv (portfolio + real MVP)"),
    ("Brend nomi", "MOSQISM — shior: 'Mashinangizga mos. Aniq.' Fayllar: Desktop\\mosqism\\brand"),
    ("Daromad modeli", "Reklama / TOP: asosiy xizmat bepul, sotuvchi e'lonini pullik ko'taradi (MVP'da faqat sxema va UI, to'lovsiz)"),
    ("Asosiy g'oya", "Foydalanuvchi mashinasini tanlaydi (marka → model → yil → dvigatel) va faqat unga mos keladigan qismlarni ko'radi. Original va analoglar yonma-yon, bir nechta sotuvchi narxi solishtiriladi."),
    ("Muammo", "Haydovchi 'bu qism mashinamga tushadimi?' degan savolga javobni Telegram guruhlar va bozordan qidiradi. Uzum/OLX'da moslik ma'lumoti yo'q yoki ishonchsiz."),
    ("Nega Uzum emas", "Uzum universal: kartochkada moslik jadvali, OEM raqam, analoglar yo'q. Biz shu bitta vertikalni chuqur qilamiz."),
    ("Maqsadli auditoriya", "1) Mashina egalari (Cobalt, Nexia 3, Damas, Spark, Gentra, Lacetti, Malibu). 2) Ustalar/avtoservislar. 3) Ehtiyot qism do'konlari (sotuvchi)."),
    ("MVP chegarasi", "5 ta model (Cobalt, Nexia 3, Damas, Spark, Gentra), ~500 qism, 3–5 test sotuvchi, yangi + b/u qismlar, uz lotin + ru, PWA + Telegram bot, mobil birinchi. VIN, ustalar katalogi, kuryer — keyingi versiyada."),
    ("Muvaffaqiyat mezoni", "Foydalanuvchi 3 bosishda o'z mashinasiga mos qismni topadi; sayt tez (LCP < 2.5s); portfolioda demo + kod + yozilgan case study."),
    ("Stack", "Next.js (App Router) + TypeScript, PostgreSQL (Neon) + Drizzle, Meilisearch, Tailwind + shadcn/ui, grammY (Telegram bot), Telegram login, Click/Payme test + naqd, PWA, Vercel."),
])

# 2. Reja
S = ["Kutilmoqda", "Jarayonda", "Bajarildi", "Bloklangan"]
sheet("Reja", ["#", "Bosqich", "Vazifa", "Natija (tayyor bo'lsa)", "Muddat", "Holat", "Izoh"],
      [5, 18, 45, 40, 12, 14, 30], [
    "0-bosqich — Tayyorgarlik (brend, qarorlar)",
    (1, "Brending", "Nom tanlash, domen va Telegram username tekshirish", "Nom tasdiqlangan, .uz domen bo'sh", "1-hafta", "Bajarildi", "Mosqism. DNS yo'q (bo'sh ko'rinadi), @mosqism bo'sh. Domenni cctld.uz'da aniq tekshirish va band qilish kerak"),
    (2, "Brending", "Logo, ranglar, shrift", "SVG logo + favicon + ranglar palitrasi", "1-hafta", "Bajarildi", "Desktop\\mosqism\\brand\\brand.html"),
    (3, "Qarorlar", "'Savollar' varag'idagi barcha savollarni yopish", "Har bir savolda 'Qaror' to'ldirilgan", "1-hafta", "Bajarildi", ""),
    (4, "Ma'lumot", "Moslik ma'lumotlari manbasini topish (katalog, do'kon prays-listlari)", "5 model bo'yicha ~500 qism ro'yxati (Excel)", "1-hafta", "Bajarildi", "Eng katta xavf — 'Muammolar' #1"),
    "1-bosqich — Poydevor",
    (5, "Sozlash", "Next.js + TS + Tailwind + shadcn, ESLint, repo, CI", "Bo'sh sayt Vercel'da ochiladi", "2-hafta", "Bajarildi", ""),
    (6, "Baza", "Drizzle sxema: mashinalar, katalog, sotuvchilar, takliflar, buyurtmalar", "Migratsiyalar ishlaydi", "2-hafta", "Bajarildi", "'Ma'lumotlar bazasi' varag'i"),
    (7, "Baza", "Seed: 5 model, modifikatsiyalar, ~500 qism (yangi + b/u), moslik, analoglar", "Demo ma'lumot to'la", "2-hafta", "Bajarildi", ""),
    (8, "i18n", "uz (lotin) + ru tillari", "Til almashtirgich ishlaydi", "2-hafta", "Bajarildi", ""),
    "2-bosqich — Katalog va moslik (asosiy qiymat)",
    (9, "Garaj", "Mashina tanlash oqimi + 'Mening garajim' (cookie/akkaunt)", "Tanlangan mashina butun saytga ta'sir qiladi", "3-hafta", "Bajarildi", ""),
    (10, "Katalog", "Kategoriyalar daraxti + moslik filtri", "Faqat mos qismlar chiqadi", "3-hafta", "Bajarildi", ""),
    (11, "Qism sahifasi", "OEM raqam, analoglar, mos mashinalar, takliflar ro'yxati", "SEO-do'st sahifa", "3-hafta", "Bajarildi", ""),
    (12, "Qidiruv", "Meilisearch: nom, OEM raqam, imlo xatolari, uz/ru sinonimlar", "'kalodka' → kolodka topiladi", "4-hafta", "Bajarildi", ""),
    "3-bosqich — Savdo",
    (13, "Auth", "Telegram login (SMS keyin)", "Kirish/chiqish ishlaydi", "4-hafta", "Bajarildi", "Qaror: Savollar #6"),
    (14, "Savat", "Ko'p sotuvchili savat, sotuvchi bo'yicha guruhlash", "Savatda sotuvchilar ajratilgan", "4-hafta", "Bajarildi", ""),
    (15, "Buyurtma", "Buyurtma → sotuvchilarga bo'linadi, statuslar", "Status tarixi ko'rinadi", "5-hafta", "Bajarildi", ""),
    (16, "To'lov", "Click/Payme test rejimi + naqd (yetkazganda)", "Test to'lov o'tadi", "5-hafta", "Bajarildi", ""),
    "4-bosqich — Sotuvchi tomoni",
    (17, "Kabinet", "Sotuvchi: takliflar, narx, qoldiq, buyurtmalar", "Sotuvchi o'zi boshqaradi", "6-hafta", "Bajarildi", ""),
    (18, "Import", "Excel/CSV prays-list import + OEM bo'yicha katalogga bog'lash", "1000 qator < 1 daqiqa", "6-hafta", "Bajarildi", "Muammolar #3"),
    (19, "Admin", "Moderatsiya: yangi qismlar, sotuvchi kiritgan mosliklarni tasdiqlash", "Admin panel", "6-hafta", "Bajarildi", ""),
    (19.5, "TOP / reklama", "Sotuvchi e'lonini ko'tarish: promotions jadvali, 'TOP' belgisi, saralashda ustunlik", "Ko'tarilgan e'lon ro'yxat boshida", "6-hafta", "Bajarildi", "Daromad modeli; MVP'da to'lovsiz"),
    "5-bosqich — Qo'shimcha va chiqarish",
    (20, "Bot", "Telegram bot: xabarnomalar + 'qism topib bering' so'rovi", "Bot ishlaydi", "7-hafta", "Bajarildi", "Webhook /api/telegram; qidiruv, 'Topib bering' so'rovi → do'kon reply → xaridor; buyurtma xabarnomalari. Deploy'dan keyin: npm run bot:setup"),
    (20.5, "PWA", "manifest, ikonkalar, offline sahifa, 'ekranga qo'shish'", "Telefonga ilova kabi o'rnatiladi", "7-hafta", "Bajarildi", "manifest, maskable ikonka, sw.js + offline.html, useOffline banneri, o'rnatish taklifi"),
    (21, "Sifat", "Testlar (moslik so'rovi, buyurtma bo'linishi), Lighthouse", "Asosiy oqimlar testlangan", "7-hafta", "Bajarildi", "Vitest + PGlite, 38 test; CI. Lighthouse mobil: Perf 95–100, LCP ≤0.9s, SEO 100. Ochiq: tugma kontrasti (a11y 96–97)"),
    (22, "Deploy", "Domen, prod baza, monitoring", "Jonli sayt", "8-hafta", "Bajarildi", "https://mosqism.vercel.app — Vercel + Neon Postgres; build'da migratsiya + demo seed; xatolar Vercel'da. .uz domen hali ulanmagan"),
    (22.5, "E'lon berish", "Sotuvchi o'zi do'kon ochadi va e'lon joylaydi; demo e'lonlar 'Namuna' belgisi bilan", "/uz/elon-berish ishlaydi", "8-hafta", "Bajarildi", "Yangi qism → 'sotuvchi aytgan' moslik admin navbatiga; yangi do'kon haqida admin Telegram'da xabar oladi"),
    (22.6, "Auth", "Bot orqali kirish (telefon raqamsiz)", "Saytda 'Bot orqali kirish' → @mosqismbot'da '✅ Kirish'", "8-hafta", "Bajarildi", "Telegram vidjetiga zaxira; token 5 daqiqa, bir marta, brauzerga bog'langan"),
    (22.7, "Marketing", "Telegram kanal @mosqismuz: platforma haqida post (uz + ru)", "Kanalda post + 'E'lon berish' tugmasi", "8-hafta", "Bajarildi", "Bot kanal admini; post /api/telegram/post orqali yuborildi"),
    (23, "Portfolio", "Case study: muammo → yechim → arxitektura → skrinshotlar", "Portfolio sahifasi + README", "8-hafta", "Kutilmoqda", ""),
], status_col="F", status_vals=S)

# 3. Muammolar
P = ["Ochiq", "Yechim tanlandi", "Hal qilindi"]
sheet("Muammolar", ["#", "Muammo / xavf", "Ta'sir", "Ehtimol", "Taklif etilgan yechim", "Holat"],
      [5, 45, 12, 12, 60, 16], [
    (1, "Moslik ma'lumotlari qayerdan olinadi? Ochiq, tayyor O'zbekiston bo'yicha baza yo'q.", "Yuqori", "Yuqori",
     "MVP: 3 model bo'yicha qo'lda yig'ish (GM katalog raqamlari, do'kon prays-listlari, ustalar bilan suhbat). Keyin: sotuvchilar qo'shadi + moderatsiya. Har moslik yozuvida 'manba' va 'tasdiqlangan' belgisi.", "Ochiq"),
    (2, "Noto'g'ri moslik → mijoz noto'g'ri qism oladi, ishonch yo'qoladi.", "Yuqori", "O'rta",
     "'Tasdiqlangan' / 'sotuvchi aytgan' belgilari; buyurtmada VIN/mashina ma'lumoti sotuvchiga ko'rinadi; 'mos kelmadi' qaytarish sababi va shu orqali ma'lumotni tuzatish.", "Ochiq"),
    (3, "Sotuvchilar prays-listlari tartibsiz (har xil nom, OEM raqamsiz).", "O'rta", "Yuqori",
     "Import: OEM raqam bo'yicha avtomatik bog'lash, topilmasa — 'bog'lanmagan' navbati, admin qo'lda bog'laydi.", "Hal qilindi"),
    (4, "Bir xil qism har xil nomlanadi (kolodka/kalodka/тормозные колодки).", "O'rta", "Yuqori",
     "Meilisearch sinonimlari + typo tolerance; uz lotin/kirill va ru sinonim lug'ati.", "Hal qilindi"),
    (5, "Real to'lov uchun yuridik shaxs va Click/Payme shartnomasi kerak.", "O'rta", "Yuqori",
     "Portfolio uchun test rejimi + 'yetkazganda naqd'. Real ishga tushirishda — YaTT/MChJ ochish.", "Ochiq"),
    (6, "SMS xizmati pullik (Eskiz/PlayMobile).", "Past", "Yuqori",
     "Qaror: MVP'da Telegram login (bepul). SMS keyingi versiyada.", "Hal qilindi"),
    (7, "Yetkazib berish: sotuvchilar har xil joyda, Uzum kabi punktlar yo'q.", "O'rta", "Yuqori",
     "Qaror: MVP'da 'olib ketish' (do'kon manzili + xarita) va sotuvchining o'z yetkazishi. Kuryer — keyin.", "Yechim tanlandi"),
    (8, "Tovuq-tuxum muammosi: sotuvchisiz xaridor yo'q, xaridorsiz sotuvchi yo'q.", "Yuqori", "Yuqori",
     "Portfolio uchun demo sotuvchilar. Real uchun: avval 3–5 do'konni bepul ulash, xaridorlarni 'qism topib bering' bot orqali jalb qilish.", "Ochiq"),
    (9, "Rasmlar: qism rasmlari yo'q yoki mualliflik huquqi bilan.", "Past", "O'rta",
     "Sotuvchi o'zi yuklaydi; demo uchun o'z rasmlarimiz yoki placeholder; brend kataloglaridan nusxa olmaslik.", "Ochiq"),
    (10, "Hajm katta: 8 hafta bir kishi uchun ko'p.", "O'rta", "O'rta",
     "Qat'iy MVP chegarasi; 4–5 bosqichlarni kerak bo'lsa keyinga surish. Asosiy qiymat — 2-bosqich. DIQQAT: 5 model tanlandi (3 o'rniga) — ma'lumot yig'ish ~1.7x ko'payadi; seed'ni avval Cobalt+Nexia 3 bilan boshlab, qolganini bosqichma-bosqich qo'shish.", "Ochiq"),
    (11, "Brend nomi band bo'lishi (domen, Telegram, Instagram, savdo belgisi).", "Past", "O'rta",
     "Mosqism: mosqism.uz/.com DNS yo'q, @mosqism Telegram bo'sh ko'rinadi. Qolgan: cctld.uz'da domenni aniq tekshirish va band qilish, Instagram'ni qo'lda tekshirish.", "Yechim tanlandi"),
    (12, "Reklama/TOP modeli: sotuvchilar kam bo'lsa, reklamaga talab bo'lmaydi.", "O'rta", "O'rta",
     "Avval bepul bilan sotuvchi bazasini yig'ish; TOP faqat yetarli trafik bo'lganda yoqiladi. Sxemada hozirdan joy qoldiramiz.", "Yechim tanlandi"),
    (13, "B/u qismlar: holati va sifati haqida nizolar.", "O'rta", "O'rta",
     "Majburiy 'holati' (A/B/C) + kamida 3 ta real rasm; b/u uchun alohida belgi va qaytarish qoidalari.", "Yechim tanlandi"),
], status_col="F", status_vals=P)

# 4. Savollar
sheet("Savollar", ["#", "Savol", "Variantlar", "Tavsiya", "Qaror (siz to'ldirasiz)"],
      [5, 45, 45, 45, 30], [
    (1, "Loyiha maqsadi: faqat portfolio yoki keyinchalik real biznes?", "A) Faqat portfolio  B) Portfolio → real ishga tushirish", "B — arxitekturani real ishga moslab qurish, lekin MVP chegarasida", "✅ Portfolio → real"),
    (2, "Qaysi modellardan boshlaymiz?", "Cobalt, Nexia 3, Damas, Spark, Gentra, Lacetti, Malibu", "Cobalt, Nexia 3, Damas (eng ko'p va eng ko'p ta'mirlanadigan)", "✅ Cobalt, Nexia 3, Damas, Spark, Gentra"),
    (3, "Tillar?", "uz lotin / uz kirill / ru", "uz lotin + ru (kirill keyin)", "✅ uz lotin + ru"),
    (4, "Moslik ma'lumotini kim kiritadi?", "A) Faqat admin  B) Sotuvchi + moderatsiya  C) Ikkalasi", "C — admin asosiy bazani, sotuvchi qo'shimcha", "✅ Admin + sotuvchi (moderatsiya bilan)"),
    (5, "VIN bo'yicha qidiruv kerakmi?", "A) MVP'da  B) Keyin", "B — MVP'da marka/model/yil/dvigatel yetadi; VIN dekoder keyin", "✅ Keyin"),
    (6, "Kirish usuli?", "A) SMS  B) Telegram login  C) Ikkalasi", "B MVP uchun (bepul), A keyin", "✅ Telegram login"),
    (7, "Yetkazib berish modeli?", "A) Olib ketish  B) Sotuvchi yetkazadi  C) Kuryer xizmati", "A + B", "✅ Olib ketish + sotuvchi yetkazadi"),
    (8, "Daromad modeli (real bo'lsa)?", "A) % har sotuvdan  B) Oylik obuna  C) Reklama/top", "MVP'da yo'q; keyin A (5–8%)", "✅ Reklama / TOP"),
    (9, "Ishlatilgan (b/u) qismlar ham bo'ladimi?", "A) Faqat yangi  B) Yangi + b/u", "B — 'holati' maydoni sxemada bor, filtr bilan", "✅ Yangi + b/u"),
    (10, "Ustalar/servislar katalogi kerakmi?", "A) MVP'da  B) Keyin", "B — lekin 'qaysi usta o'rnatadi' g'oyasi kuchli farqlovchi", "✅ Keyin"),
    (11, "Mobil ilova?", "A) Faqat sayt (PWA)  B) Native ilova", "A — PWA + Telegram bot", "✅ PWA + Telegram bot"),
    (12, "Loyiha papkasi va repo nomi?", "Brend nomi tanlangandan keyin", "Desktop\\<brend-nomi>, GitHub public repo", "✅ Desktop\\mosqism, repo: mosqism"),
    (13, "Dizayn: o'zimiz yoki Figma/Canva'da avval maket?", "A) To'g'ridan-to'g'ri kodda  B) Avval maket", "A — shadcn asosida, brend ranglari bilan", "✅ To'g'ridan-to'g'ri kodda"),
])

# 5. Ma'lumotlar bazasi
sheet("Ma'lumotlar bazasi", ["Jadval", "Ustunlar", "Vazifasi"], [20, 70, 45], [
    "Mashinalar ierarxiyasi",
    ("makes", "id, name, slug, logo", "Marka (Chevrolet)"),
    ("models", "id, make_id, name, slug", "Model (Cobalt)"),
    ("generations", "id, model_id, name, year_from, year_to", "Avlod (2013–2023)"),
    ("modifications", "id, generation_id, engine, fuel, transmission, power_hp", "Aniq versiya (1.5 benzin AT)"),
    "Katalog",
    ("categories", "id, parent_id, slug, name_uz, name_ru, icon", "Kategoriya daraxti"),
    ("brands", "id, name, country, is_oem", "Ishlab chiqaruvchi (GM, Bosch)"),
    ("parts", "id, category_id, brand_id, part_number, name_uz, name_ru, description, specs jsonb, images[]", "Katalogdagi qism (bitta mahsulot)"),
    ("part_fitments", "part_id, modification_id, position (old/orqa/chap/o'ng), note, source, verified", "⭐ Moslik — asosiy jadval"),
    ("part_crossrefs", "part_id, analog_part_id, type (oem/analog)", "Original ↔ analoglar"),
    "Bozor",
    ("sellers", "id, user_id, shop_name, phone, address, lat, lng, rating, verified", "Do'kon"),
    ("offers", "id, part_id, seller_id, price, stock, condition (yangi/b-u), delivery_days, active", "Sotuvchi taklifi (narx)"),
    ("promotions", "id, offer_id, seller_id, type (top/banner), starts_at, ends_at, price, status", "TOP / reklama (daromad modeli)"),
    ("import_rows", "id, seller_id, raw jsonb, matched_part_id, status", "Prays-list import navbati"),
    "Foydalanuvchi va buyurtmalar",
    ("users", "id, telegram_id (asosiy kirish), phone, name, role (buyer/seller/admin)", "Foydalanuvchi (Telegram login)"),
    ("user_garage", "id, user_id, modification_id, nickname, vin, is_default", "Mening garajim"),
    ("orders", "id, user_id, status, total, delivery_type, address, payment_method, payment_status", "Buyurtma"),
    ("order_items", "id, order_id, offer_id, seller_id, qty, price, status", "Sotuvchi bo'yicha bo'linadi"),
    ("order_status_log", "id, order_id, status, at, by_user_id", "Status tarixi"),
    ("part_requests", "id, user_id, modification_id, text, photo, status", "'Qism topib bering'"),
])

# 6. Brending
sheet("Brending", ["Nom", "Ma'nosi", "Kuchli tomoni", "Zaif tomoni", ".uz domen", "Telegram @", "Ovoz (1–5)"],
      [16, 35, 35, 30, 14, 14, 10], [
    ("✅ Mosqism (TANLANDI)", "'mos qism' — mashinangizga mos keladigan qism", "Asosiy qiymatni nomning o'zi aytadi", "Biroz rasmiy", "DNS yo'q — cctld.uz'da tasdiqlash", "@mosqism bo'sh ko'rinadi", ""),
    ("Tushadi", "'bu qism tushadimi?' — haydovchilar so'zlashuvi", "Esda qoladi, xalqona, kulgili", "Boshqa ma'noda ham tushunilishi mumkin", "tekshirish", "tekshirish", ""),
    ("Detalchi", "'detal' + '-chi' (usta ma'nosi)", "Ruscha so'zlashuvga yaqin, tushunarli", "Juda umumiy", "tekshirish", "tekshirish", ""),
    ("Garajim", "'mening garajim' — shaxsiy mashina markazi", "'Garaj' funksiyasiga bog'liq, iliq", "Qism sotish g'oyasi aniq emas", "tekshirish", "tekshirish", ""),
    ("Zapchi", "'zapchast' qisqartmasi", "Qisqa, tez aytiladi", "Ruscha asos", "tekshirish", "tekshirish", ""),
    "Mosqism brendi (tasdiqlangan)",
    ("Shior", "Mashinangizga mos. Aniq.", "", "", "", "", ""),
    ("Logo", "Shesterna + ✓ belgisi; mos (grafit) + qism (oranj)", "Fayllar: logo.svg, logo-dark.svg, logo-mark.svg, favicon.svg", "", "", "", ""),
    ("Asosiy rang", "Mos oranj #F97316 (hover #EA580C, fon #FFF7ED) — harakatlar", "", "", "", "", ""),
    ("Ikkinchi rang", "Grafit #1F2937 (ikkinchi matn #4B5563) — matn, ishonch", "", "", "", "", ""),
    ("Holat ranglari", "Yashil #16A34A — faqat 'mos keladi'; qizil #DC2626 — 'mos emas'", "", "", "", "", ""),
    ("Shrift", "Manrope (lotin + kirill), zaxira Inter", "", "", "", "", ""),
    ("Qo'llanma", "Desktop\\mosqism\\brand\\brand.html", "", "", "", "", ""),
])

wb.save(OUT)
print("ok", OUT)
