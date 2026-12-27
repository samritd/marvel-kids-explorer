// ============================================================
// ข้อมูลอัญมณีอินฟินิตี้ทั้ง 6 เม็ด (Infinity Stones) & มัลติเวิร์สฉบับเข้าใจง่าย
// ============================================================

export const STONES = [
    {
        id: 'space',
        name: 'อัญมณีมิติ (Space)',
        colorName: 'สีฟ้า (เทสเซอแรคต์)',
        color: '#38bdf8',
        emoji: '🔷',
        bg: 'from-sky-300 to-blue-500',
        border: 'border-sky-300',
        power: 'เปิดประตูวาร์ปไปที่ไหนในจักรวาลก็ได้ในพริบตา!',
        kidDesc: 'ซ่อนอยู่ในกล่องสี่เหลี่ยมสีฟ้าชื่อ "เทสเซอแรคต์" โผล่มาตั้งแต่เรื่องกัปตันอเมริกาภาค 1 โลกิเคยขโมยไปใช้ แถมน้องแมวส้ม "กู๊ส" ในเรื่องกัปตันมาร์เวลเคยกลืนมันลงท้องด้วยนะ!',
        movies: ['Captain America 1', 'The Avengers', 'Captain Marvel', 'Avengers: Infinity War', 'Avengers: Endgame']
    },
    {
        id: 'mind',
        name: 'อัญมณีจิตใจ (Mind)',
        colorName: 'สีเหลือง',
        color: '#facc15',
        emoji: '💛',
        bg: 'from-yellow-300 to-amber-500',
        border: 'border-yellow-300',
        power: 'มอบสติปัญญาสุดล้ำ ยิงลำแสง และอ่านความคิดได้!',
        kidDesc: 'เดิมซ่อนอยู่ในคทาของโลกิใน Avengers 1 ก่อนจะถูกนำมาติดไว้บนหน้าผากของหุ่นยนต์ฮีโร่สุดใจดีชื่อ "วิชั่น"!',
        movies: ['The Avengers', 'Avengers: Age of Ultron', 'Avengers: Infinity War', 'WandaVision']
    },
    {
        id: 'reality',
        name: 'อัญมณีความจริง (Reality)',
        colorName: 'สีแดง',
        color: '#f43f5e',
        emoji: '♦️',
        bg: 'from-rose-400 to-red-600',
        border: 'border-rose-300',
        power: 'เสกเปลี่ยนสิ่งของให้กลายเป็นอะไรก็ได้เหมือนมายากล!',
        kidDesc: 'ธานอสเคยใช้อัญมณีสีแดงเม็ดนี้เสกปืนของสตาร์ลอร์ดให้กลายเป็นฟองสบู่ปุ๋งๆ เฉยเลย!',
        movies: ['Thor: The Dark World', 'Avengers: Infinity War', 'Avengers: Endgame']
    },
    {
        id: 'power',
        name: 'อัญมณีพลัง (Power)',
        colorName: 'สีม่วง',
        color: '#c084fc',
        emoji: '🟣',
        bg: 'from-purple-300 to-fuchsia-600',
        border: 'border-purple-300',
        power: 'ปล่อยระเบิดพลังทำลายล้างมหาศาล แข็งแกร่งที่สุด!',
        kidDesc: 'อยู่ในลูกกลมๆ ที่แก๊งการ์เดียนส์ ออฟ เดอะ กาแล็กซี่ ภาค 1 จับมือกันรวมพลังปกป้องดาวซานดาร์ไว้ได้!',
        movies: ['Guardians of the Galaxy', 'Avengers: Infinity War', 'Avengers: Endgame']
    },
    {
        id: 'time',
        name: 'อัญมณีเวลา (Time)',
        colorName: 'สีเขียว',
        color: '#34d399',
        emoji: '🟢',
        bg: 'from-emerald-300 to-green-600',
        border: 'border-emerald-300',
        power: 'ย้อนเวลากลับไปอดีต หยุดเวลา หรือดูอนาคตล่วงหน้าได้!',
        kidDesc: 'ซ่อนอยู่ในสร้อยคอเวทมนตร์ของ "ด็อกเตอร์สเตรนจ์" เขาเคยใช้มันดูอนาคตถึง 14 ล้านแบบเพื่อหาทางเอาชนะธานอส!',
        movies: ['Doctor Strange', 'Avengers: Infinity War', 'Avengers: Endgame']
    },
    {
        id: 'soul',
        name: 'อัญมณีวิญญาณ (Soul)',
        colorName: 'สีส้ม',
        color: '#fb923c',
        emoji: '🟠',
        bg: 'from-orange-300 to-amber-600',
        border: 'border-orange-300',
        power: 'ลึกลับที่สุด! เชื่อมโยงกับหัวใจและวิญญาณของทุกชีวิต',
        kidDesc: 'ซ่อนอยู่บนดาวลึกลับชื่อ "วอร์เมียร์" มีเพียงคนที่ยอมเสียสละสิ่งที่ตัวเองรักมากที่สุดเท่านั้นถึงจะได้ครอบครอง!',
        movies: ['Avengers: Infinity War', 'Avengers: Endgame']
    }
];

export const MULTIVERSE_BUBBLES = [
    {
        id: 'bubble-earth-616',
        emoji: '🫧',
        title: 'ฟองสบู่ใบที่ 1 (โลกของเรา)',
        desc: 'ในโลกนี้ มีสไปเดอร์แมน (ทอม ฮอลแลนด์) ที่เป็นลูกศิษย์ของไอรอนแมน และมีทีมอเวนเจอร์สคอยปกป้องโลก',
        borderClass: 'border-sky-500/40',
        titleClass: 'text-sky-300'
    },
    {
        id: 'bubble-spidey-variants',
        emoji: '🕷️🕷️🕷️',
        title: 'ฟองสบู่ใบที่ 2 และ 3',
        desc: 'ในฟองสบู่อื่นๆ ก็มีสไปเดอร์แมนเหมือนกัน! แต่หน้าตาไม่เหมือนกัน บางคนปล่อยใยจากข้อมือได้เองเลย!',
        borderClass: 'border-purple-500/40',
        titleClass: 'text-purple-300'
    },
    {
        id: 'bubble-portals',
        emoji: '✨🚪',
        title: 'เมื่อประตูมิติเปิดออก!',
        desc: 'ด็อกเตอร์สเตรนจ์ใช้เวทมนตร์เปิดประตูข้ามฟองสบู่ได้ ทำให้ฮีโร่จากหลายโลก (รวมถึง แฟนแทสติก โฟร์ และ X-Men!) มาเจอกันได้นั่นเอง!',
        borderClass: 'border-amber-500/40',
        titleClass: 'text-amber-300'
    }
];
