import { logos } from './logos.js';
const keys = ['products','close','appearance','system','light','dark','account','manageAccount','navigation','home'];
const rows = {
 en:['Switch product','Close','Appearance','System','Light','Dark','Account','Manage account','Navigation','Integ.Life home'],
 zh:['切换产品','关闭','外观','跟随系统','浅色','深色','账户','管理账户','导航','Integ.Life 首页'],
 es:['Cambiar producto','Cerrar','Apariencia','Sistema','Claro','Oscuro','Cuenta','Gestionar cuenta','Navegación','Inicio de Integ.Life'],
 fr:['Changer de produit','Fermer','Apparence','Système','Clair','Sombre','Compte','Gérer le compte','Navigation','Accueil Integ.Life'],
 de:['Produkt wechseln','Schließen','Darstellung','System','Hell','Dunkel','Konto','Konto verwalten','Navigation','Integ.Life Startseite'],
 id:['Ganti produk','Tutup','Tampilan','Sistem','Terang','Gelap','Akun','Kelola akun','Navigasi','Beranda Integ.Life'],
 vi:['Chuyển sản phẩm','Đóng','Giao diện','Hệ thống','Sáng','Tối','Tài khoản','Quản lý tài khoản','Điều hướng','Trang chủ Integ.Life'],
 th:['สลับผลิตภัณฑ์','ปิด','รูปแบบ','ระบบ','สว่าง','มืด','บัญชี','จัดการบัญชี','การนำทาง','หน้าหลัก Integ.Life'],
 ja:['製品を切り替え','閉じる','外観','システム','ライト','ダーク','アカウント','アカウント管理','ナビゲーション','Integ.Life ホーム'],
 ko:['제품 전환','닫기','화면 모드','시스템','라이트','다크','계정','계정 관리','탐색','Integ.Life 홈'],
 hi:['उत्पाद बदलें','बंद करें','दिखावट','सिस्टम','हल्का','गहरा','खाता','खाता प्रबंधन','नेविगेशन','Integ.Life होम'],
 ar:['تبديل المنتج','إغلاق','المظهر','النظام','فاتح','داكن','الحساب','إدارة الحساب','التنقل','الرئيسية Integ.Life'],
};
// 0.8.0 shell strings: sign in, sign out, language, more (phone overflow), account menu.
const shellKeys = ['signIn','signOut','language','more','accountMenu'];
const shellRows = {
 en:['Sign in','Sign out','Language','More','Account menu'],
 zh:['登录','退出登录','语言','更多','账户菜单'],
 es:['Iniciar sesión','Cerrar sesión','Idioma','Más','Menú de la cuenta'],
 fr:['Se connecter','Se déconnecter','Langue','Plus','Menu du compte'],
 de:['Anmelden','Abmelden','Sprache','Mehr','Kontomenü'],
 id:['Masuk','Keluar','Bahasa','Lainnya','Menu akun'],
 vi:['Đăng nhập','Đăng xuất','Ngôn ngữ','Thêm','Menu tài khoản'],
 th:['เข้าสู่ระบบ','ออกจากระบบ','ภาษา','เพิ่มเติม','เมนูบัญชี'],
 ja:['ログイン','ログアウト','言語','その他','アカウントメニュー'],
 ko:['로그인','로그아웃','언어','더보기','계정 메뉴'],
 hi:['साइन इन','साइन आउट','भाषा','और','खाता मेनू'],
 ar:['تسجيل الدخول','تسجيل الخروج','اللغة','المزيد','قائمة الحساب'],
};
export function shellLabels(locale = 'en') {
 const lang = String(locale || 'en').toLowerCase().split('-')[0];
 const row = rows[lang] || rows.en, extra = shellRows[lang] || shellRows.en;
 return { ...Object.fromEntries(keys.map((key,i)=>[key,row[i]])), ...Object.fromEntries(shellKeys.map((key,i)=>[key,extra[i]])) };
}
export const products = [
 {id:'app',name:'Integ.Life',href:'https://app.integ.life/',domain:'app.integ.life',listed:true,access:'account',group:'life'},
 {id:'chat',name:'Integ-Chat',href:'https://chat.integ.life/',domain:'chat.integ.life',listed:true,access:'account',group:'life'},
 {id:'lingulet',name:'Lingulet',href:'https://lang.integ.life/',domain:'lang.integ.life',listed:true,access:'open',group:'learn'},
 {id:'tools',name:'Integ Tools',href:'https://tools.integ.life/',domain:'tools.integ.life',listed:true,access:'open',group:'life'},
 {id:'games',name:'Integ Games',href:'https://games.integ.life/',domain:'games.integ.life',listed:true,access:'open',group:'play'},
 {id:'chinese-chess',name:'Chinese Chess',href:'https://chinese-chess.integ.life/',domain:'chinese-chess.integ.life',listed:true,access:'account',group:'play'},
 {id:'chess',name:'Chess',href:'https://chess.integ.life/',domain:'chess.integ.life',listed:true,access:'account',group:'play'},
 {id:'snake',name:'Snake Arena',href:'https://snake.integ.life/',domain:'snake.integ.life',listed:true,access:'open',group:'play'},
 {id:'blog',name:'Field Notes',href:'https://blog.integ.life/',domain:'blog.integ.life',listed:true,access:'open',group:'learn'},
 // 0.8.1 (2026-12-10): every public product is in the switcher (see README "Registry 0.8.1").
 {id:'knowledge',name:'Knowledge Graph',href:'https://knowledge.integ.life/',domain:'knowledge.integ.life',listed:true,access:'open',group:'learn'},
 {id:'elements',name:'Say the Elements',href:'https://elements.integ.life/',domain:'elements.integ.life',listed:true,access:'open',group:'learn'},
 {id:'story',name:'And Then?',href:'https://story.integ.life/',domain:'story.integ.life',listed:true,access:'account',group:'learn'},
 // 0.8.2: Lab stays registered (its own bar uses this name and mark) but is not shown in the switcher (Yangyu, 2026-12-10).
 {id:'lab',name:'Integ Lab',href:'https://lab.integ.life/',domain:'lab.integ.life',listed:true,access:'open',group:'play',switcher:false},
 {id:'fitness',name:'Hopmodo',href:'https://fitness.integ.life/',domain:'fitness.integ.life',listed:true,access:'open',group:'play'},
 {id:'party',name:'Integ Party',href:'https://party.integ.life/',domain:'party.integ.life',listed:true,access:'open',group:'play'},
 // One entry for the ~37 single-toy sites: the toys section of the site index (no dedicated toy hub yet).
 {id:'toys',name:'Toys',names:{zh:'玩具',es:'Juguetes',fr:'Jouets',de:'Spielzeug',id:'Mainan',vi:'Đồ chơi',th:'ของเล่น',ja:'おもちゃ',ko:'장난감',hi:'खिलौने',ar:'ألعاب مسلية'},href:'https://integ.life/sites/#toys',domain:'integ.life/sites',listed:false,access:'open',group:'play'},
 {id:'3d',name:'3D Model Viewer',href:'https://3d.integ.life/',domain:'3d.integ.life',listed:true,access:'open',group:'life'},
 {id:'kids',name:'Kids Quest',names:{zh:'任务小勇士'},href:'https://kids.integ.life/',domain:'kids.integ.life',listed:true,access:'account',group:'life',lang:'zh'},
].map(item => ({...item, logo:logos[item.id] || logos.home}));
const descriptions = {
 en:['Todo · Notes, plus money and calendar.','Collaborate in rooms, direct messages and threads.','Learn languages through reading, vocabulary and courses.','Browser tools for text, data and calculations.','Explore and play bite-sized browser games.','Learn Xiangqi, analyze positions and play matches.','Learn chess, analyze positions and play matches.','Play multiplayer Snake with friends.','Read articles about products, AI and focused work.'],
 zh:['待办 · 笔记，还有记账与日历。','通过频道、私聊和话题与人及 AI 协作。','通过阅读、词汇和课程学习语言。','在浏览器中处理文字、数据与计算。','发现并畅玩轻量浏览器小游戏。','学习中国象棋、分析棋局与对弈。','学习国际象棋、分析棋局与对弈。','和朋友一起玩多人贪吃蛇。','阅读产品、AI 与专注工作相关的文章。'],
 es:['Tareas · Notas, además de finanzas y calendario.','Colabora en salas, mensajes directos e hilos.','Aprende idiomas con lecturas, vocabulario y cursos.','Herramientas de texto, datos y cálculo en el navegador.','Descubre pequeños juegos para el navegador.','Aprende xiangqi, analiza posiciones y juega.','Aprende ajedrez, analiza posiciones y juega.','Juega a Snake multijugador con amigos.','Artículos sobre productos, IA y trabajo enfocado.'],
 fr:['Tâches · Notes, plus finances et calendrier.','Collaborez dans des salons, messages et fils.','Apprenez les langues par la lecture et des cours.','Outils de texte, de données et de calcul en ligne.','Découvrez de petits jeux pour navigateur.','Apprenez le xiangqi, analysez et jouez.','Apprenez les échecs, analysez et jouez.','Jouez à Snake à plusieurs avec vos amis.','Articles sur les produits, l’IA et le travail concentré.'],
 de:['Aufgaben · Notizen, dazu Finanzen und Kalender.','Arbeite in Räumen, Direktnachrichten und Threads zusammen.','Lerne Sprachen mit Lesetexten, Vokabeln und Kursen.','Browser-Werkzeuge für Text, Daten und Berechnungen.','Entdecke kleine Spiele für den Browser.','Lerne Xiangqi, analysiere Stellungen und spiele.','Lerne Schach, analysiere Stellungen und spiele.','Spiele Multiplayer-Snake mit Freunden.','Artikel über Produkte, KI und konzentriertes Arbeiten.'],
 id:['Tugas · Catatan, plus keuangan dan kalender.','Berkolaborasi lewat ruang, pesan langsung, dan utas.','Belajar bahasa melalui bacaan, kosakata, dan kursus.','Alat peramban untuk teks, data, dan perhitungan.','Temukan permainan singkat di peramban.','Belajar xiangqi, analisis posisi, dan bermain.','Belajar catur, analisis posisi, dan bermain.','Mainkan Snake bersama teman.','Artikel tentang produk, AI, dan kerja terfokus.'],
 vi:['Việc cần làm · Ghi chú, cùng tài chính và lịch.','Cộng tác qua phòng, tin nhắn riêng và chủ đề.','Học ngôn ngữ qua bài đọc, từ vựng và khóa học.','Công cụ xử lý văn bản, dữ liệu và tính toán.','Khám phá trò chơi ngắn trên trình duyệt.','Học cờ tướng, phân tích thế cờ và thi đấu.','Học cờ vua, phân tích thế cờ và thi đấu.','Chơi Snake nhiều người cùng bạn bè.','Bài viết về sản phẩm, AI và làm việc tập trung.'],
 th:['สิ่งที่ต้องทำ · บันทึก พร้อมการเงินและปฏิทิน','ทำงานร่วมกันผ่านห้อง ข้อความส่วนตัว และเธรด','เรียนภาษาผ่านบทอ่าน คำศัพท์ และหลักสูตร','เครื่องมือข้อความ ข้อมูล และคำนวณในเบราว์เซอร์','ค้นพบเกมสั้น ๆ ที่เล่นได้ในเบราว์เซอร์','เรียนหมากรุกจีน วิเคราะห์กระดาน และเล่น','เรียนหมากรุกสากล วิเคราะห์กระดาน และเล่น','เล่นเกมงูหลายคนกับเพื่อน','อ่านเรื่องผลิตภัณฑ์ AI และการทำงานอย่างมีสมาธิ'],
 ja:['タスク · ノート、家計とカレンダーも。','ルーム、個別メッセージ、スレッドで共同作業。','読書、語彙、コースで言語を学ぶ。','文章、データ、計算のブラウザーツール。','手軽なブラウザーゲームを見つけて遊ぶ。','シャンチーを学び、局面を分析して対局。','チェスを学び、局面を分析して対局。','友達とマルチプレイヤーのスネークで遊ぶ。','製品、AI、集中する働き方について読む。'],
 ko:['할 일 · 노트, 가계부와 달력까지.','방, 개인 메시지, 스레드로 협업하세요.','읽기, 어휘와 강좌로 언어를 배우세요.','텍스트, 데이터와 계산을 위한 브라우저 도구.','짧게 즐길 수 있는 브라우저 게임을 만나세요.','중국 장기를 배우고, 분석하고, 대국하세요.','체스를 배우고, 분석하고, 대국하세요.','친구들과 멀티플레이어 스네이크를 즐기세요.','제품, AI와 집중하는 일에 관한 글.'],
 hi:['कार्य · नोट्स, साथ में वित्त और कैलेंडर।','रूम, निजी संदेश और थ्रेड में सहयोग करें।','पठन, शब्दावली और पाठ्यक्रम से भाषाएँ सीखें।','टेक्स्ट, डेटा और गणना के ब्राउज़र टूल।','छोटे ब्राउज़र गेम खोजें और खेलें।','चीनी शतरंज सीखें, विश्लेषण करें और खेलें।','शतरंज सीखें, विश्लेषण करें और खेलें।','दोस्तों के साथ मल्टीप्लेयर स्नेक खेलें।','उत्पादों, AI और एकाग्र कार्य पर लेख पढ़ें।'],
 ar:['المهام · الملاحظات، مع المال والتقويم.','تعاون عبر الغرف والرسائل الخاصة والمناقشات.','تعلّم اللغات بالقراءة والمفردات والدورات.','أدوات للنصوص والبيانات والحسابات في المتصفح.','اكتشف ألعابًا قصيرة والعبها في المتصفح.','تعلّم الشطرنج الصيني وحلّل المواقف والعب.','تعلّم الشطرنج وحلّل المواقف والعب.','العب سنيك مع أصدقائك عبر الإنترنت.','مقالات عن المنتجات والذكاء الاصطناعي والعمل المركّز.'],
};
// 0.8.1 entries, in products order after blog: knowledge, elements, story, lab, fitness, party, toys, 3d, kids.
const moreDescriptions = {
 en:['Hard ideas turned into interactive pages you can play with.','A talking periodic table in US and UK English.','A voice storyteller that listens back, for ages 3 to 10.','Small web toys, puzzles and visual essays.','Camera movement games: jump, squat and play.','Party games on the big screen, played from phones.','Quick stress-relief toys: smash, pop and squish.','Open STL, OBJ, GLB and 3MF models in the browser.','Turn kids’ daily tasks into a game with rewards.'],
 zh:['把难懂的知识做成能上手玩的交互页。','会说话的元素周期表，美式和英式发音。','会接话的语音讲故事，适合 3 到 10 岁。','小玩具、小谜题和可视化短文。','用摄像头跳、蹲、动起来的运动游戏。','大屏幕上的派对游戏，用手机来玩。','解压小玩具：砸、戳、捏。','在浏览器里打开 STL、OBJ、GLB、3MF 模型。','把孩子每天的任务变成有奖励的养成游戏。'],
 es:['Ideas difíciles convertidas en páginas interactivas.','Una tabla periódica que habla, en inglés de EE. UU. y del Reino Unido.','Un narrador por voz que escucha, para niños de 3 a 10 años.','Pequeños juguetes web, acertijos y ensayos visuales.','Juegos de movimiento con la cámara: salta y juega.','Juegos de fiesta en pantalla grande, desde el móvil.','Juguetes antiestrés rápidos: romper, explotar, apretar.','Abre modelos STL, OBJ, GLB y 3MF en el navegador.','Convierte las tareas diarias de los niños en un juego.'],
 fr:['Des notions difficiles en pages interactives.','Un tableau périodique parlant, en anglais américain et britannique.','Un conteur vocal qui écoute, pour les 3 à 10 ans.','Petits jouets web, énigmes et essais visuels.','Jeux de mouvement avec la caméra : sautez et jouez.','Jeux de soirée sur grand écran, joués au téléphone.','Petits jouets anti-stress : casser, éclater, écraser.','Ouvrez des modèles STL, OBJ, GLB et 3MF en ligne.','Les tâches des enfants deviennent un jeu à récompenses.'],
 de:['Schwierige Themen als interaktive Seiten zum Ausprobieren.','Ein sprechendes Periodensystem in US- und UK-Englisch.','Ein Sprach-Erzähler, der zuhört, für 3- bis 10-Jährige.','Kleine Web-Spielzeuge, Rätsel und visuelle Essays.','Bewegungsspiele mit der Kamera: springen und spielen.','Partyspiele auf dem großen Bildschirm, per Handy gespielt.','Schnelle Anti-Stress-Spielzeuge zum Zerschlagen und Quetschen.','STL-, OBJ-, GLB- und 3MF-Modelle im Browser öffnen.','Tägliche Aufgaben von Kindern als Spiel mit Belohnungen.'],
 id:['Konsep sulit dijadikan halaman interaktif.','Tabel periodik yang berbicara dalam bahasa Inggris AS dan Inggris.','Pendongeng suara yang mendengarkan, untuk usia 3–10.','Mainan web kecil, teka-teki, dan esai visual.','Game gerak dengan kamera: lompat, jongkok, bermain.','Game pesta di layar besar, dimainkan dari ponsel.','Mainan pereda stres: pecahkan, letuskan, remas.','Buka model STL, OBJ, GLB, dan 3MF di peramban.','Ubah tugas harian anak menjadi game berhadiah.'],
 vi:['Kiến thức khó thành trang tương tác để tự khám phá.','Bảng tuần hoàn biết nói, giọng Anh-Mỹ và Anh-Anh.','Người kể chuyện bằng giọng nói biết lắng nghe, cho trẻ 3–10 tuổi.','Đồ chơi web nhỏ, câu đố và bài luận trực quan.','Trò chơi vận động bằng camera: nhảy, ngồi xổm, chơi.','Trò chơi tiệc trên màn hình lớn, chơi bằng điện thoại.','Đồ chơi giải tỏa căng thẳng: đập, bóp, nổ.','Mở mô hình STL, OBJ, GLB và 3MF trên trình duyệt.','Biến việc hằng ngày của trẻ thành trò chơi có thưởng.'],
 th:['ความรู้ยาก ๆ ทำเป็นหน้าโต้ตอบที่ลองเล่นได้','ตารางธาตุที่พูดได้ ทั้งสำเนียงอเมริกันและอังกฤษ','นักเล่านิทานด้วยเสียงที่ฟังและตอบ สำหรับเด็ก 3–10 ปี','ของเล่นเว็บเล็ก ๆ ปริศนา และเรียงความภาพ','เกมเคลื่อนไหวด้วยกล้อง: กระโดด ย่อ และเล่น','เกมปาร์ตี้บนจอใหญ่ เล่นผ่านมือถือ','ของเล่นคลายเครียด: ทุบ บีบ ป๊อป','เปิดโมเดล STL, OBJ, GLB และ 3MF ในเบราว์เซอร์','เปลี่ยนงานประจำวันของเด็กเป็นเกมพร้อมรางวัล'],
 ja:['難しい知識を触って学べるインタラクティブなページに。','米英の発音で話す周期表。','話しかけると答える音声のお話、3〜10歳向け。','小さなウェブのおもちゃ、パズル、ビジュアルエッセイ。','カメラで跳んで、しゃがんで遊ぶ運動ゲーム。','大画面で遊ぶパーティーゲーム、操作はスマホで。','すぐ遊べるストレス解消おもちゃ。','STL、OBJ、GLB、3MF をブラウザーで開く。','子どもの毎日のタスクをごほうび付きのゲームに。'],
 ko:['어려운 지식을 직접 만져 보는 인터랙티브 페이지로.','미국·영국 영어로 말하는 주기율표.','말을 들어 주는 음성 이야기꾼, 3~10세용.','작은 웹 장난감, 퍼즐과 비주얼 에세이.','카메라로 뛰고 앉으며 즐기는 운동 게임.','큰 화면 파티 게임, 휴대폰으로 플레이.','스트레스를 푸는 짧은 장난감.','STL, OBJ, GLB, 3MF 모델을 브라우저에서 열기.','아이의 하루 할 일을 보상이 있는 게임으로.'],
 hi:['कठिन विषय, खेलकर समझने लायक इंटरैक्टिव पेज।','अमेरिकी और ब्रिटिश अंग्रेज़ी में बोलने वाली आवर्त सारणी।','सुनकर जवाब देने वाला आवाज़ कथावाचक, 3–10 वर्ष के लिए।','छोटे वेब खिलौने, पहेलियाँ और दृश्य निबंध।','कैमरे से कूदें, बैठें और खेलें।','बड़ी स्क्रीन पर पार्टी गेम, फ़ोन से खेलें।','तनाव कम करने वाले छोटे खिलौने।','STL, OBJ, GLB और 3MF मॉडल ब्राउज़र में खोलें।','बच्चों के रोज़ के काम को इनाम वाले खेल में बदलें।'],
 ar:['أفكار صعبة في صفحات تفاعلية يمكنك تجربتها.','جدول دوري ناطق بالإنجليزية الأمريكية والبريطانية.','راوٍ صوتي يصغي ويرد، للأعمار من 3 إلى 10.','ألعاب ويب صغيرة وألغاز ومقالات مرئية.','ألعاب حركة بالكاميرا: اقفز واجلس والعب.','ألعاب حفلات على الشاشة الكبيرة تُلعب من الهاتف.','ألعاب سريعة لتخفيف التوتر.','افتح نماذج STL وOBJ وGLB و3MF في المتصفح.','حوّل مهام الأطفال اليومية إلى لعبة بمكافآت.'],
};
export function productList(locale='en') {
 const lang=String(locale||'en').toLowerCase().split('-')[0];
 const copy=[...(descriptions[lang] || descriptions.en), ...(moreDescriptions[lang] || moreDescriptions.en)];
 // Optional per-locale names (e.g. Toys / 玩具); product names are otherwise not translated.
 return products.map((item,index)=>({...item,name:item.names?.[lang] || item.name,description:copy[index]}));
}

const categoryRows = {
 en:['Tools & life','Learning & reading','Games'],
 zh:['工具与生活','学习与阅读','游戏'],
 es:['Herramientas y vida','Aprender y leer','Juegos'],
 fr:['Outils et quotidien','Apprendre et lire','Jeux'],
 de:['Werkzeuge & Alltag','Lernen & Lesen','Spiele'],
 id:['Alat & keseharian','Belajar & membaca','Game'],
 vi:['Công cụ & cuộc sống','Học & đọc','Trò chơi'],
 th:['เครื่องมือและชีวิตประจำวัน','การเรียนรู้และการอ่าน','เกม'],
 ja:['ツールと暮らし','学習と読書','ゲーム'],
 ko:['도구와 일상','학습과 읽기','게임'],
 hi:['टूल और दैनिक जीवन','सीखना और पढ़ना','गेम'],
 ar:['الأدوات والحياة','التعلم والقراءة','الألعاب'],
};
const categories = [
 {id:'life'},
 {id:'learn'},
 {id:'play'},
];
export function productGroups(locale = 'en') {
 const labels=categoryRows[locale.toLowerCase().split('-')[0]] || categoryRows.en;
 const entries=productList(locale).filter(item=>item.switcher!==false);
 return categories.map((group,index)=>({id:group.id,label:labels[index],products:entries.filter(item=>item.group===group.id)}));
}
