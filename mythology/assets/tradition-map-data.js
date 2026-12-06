"use strict";

// Representative places for browsing specific traditions, rounded to tenths of a degree.
// A point may mark a source setting, documented community, or archaeological example.
// It does not delineate the tradition's range or identify a single place of origin.
window.ATLAS_TRADITION_MAP = {
  points: [
    // North America. The archaeological anchors are Mesa Verde and Cahokia.
    { id: "inuit", regionId: "north-america", lon: -68.5, lat: 67.0, label: "因纽特传统", overview: 75 },
    { id: "tlingit", regionId: "north-america", lon: -135.3, lat: 57.1, label: "特林吉特传统", overview: 55 },
    { id: "haudenosaunee", regionId: "north-america", lon: -76.2, lat: 42.9, label: "豪德诺索尼传统", overview: 60 },
    { id: "ancestral-puebloan-label", regionId: "north-america", lon: -108.5, lat: 37.2, label: "祖先普韦布洛", overview: 70 },
    { id: "lakota", regionId: "north-america", lon: -102.6, lat: 43.3, label: "拉科塔传统" },
    { id: "mississippian-clue", regionId: "north-america", lon: -90.1, lat: 38.7, label: "密西西比文化" },

    // Mesoamerica and Caribbean. Mexica and Maya anchors use Tenochtitlan and Tikal.
    { id: "nahua-mexica", regionId: "central-america", lon: -99.1, lat: 19.4, label: "阿兹特克传统", overview: 93 },
    { id: "maya-nav", regionId: "central-america", lon: -89.6, lat: 17.2, label: "玛雅传统", overview: 92 },
    { id: "maya-kiche", regionId: "central-america", lon: -91.2, lat: 15.0, label: "基切玛雅传统" },
    { id: "olmec", regionId: "central-america", lon: -94.0, lat: 18.1, label: "奥尔梅克信仰" },
    { id: "taina", regionId: "caribbean", lon: -66.7, lat: 18.1, label: "泰诺传统", overview: 72 },
    { id: "haitian-vodou", regionId: "caribbean", lon: -72.3, lat: 18.5, label: "海地伏都教" },
    { id: "cuban-lucumi", regionId: "caribbean", lon: -81.6, lat: 23.0, label: "古巴卢库米" },

    // South America. Cusco represents the Inca source material.
    { id: "inca", regionId: "south-america", lon: -72.0, lat: -13.5, label: "印加传统", overview: 94 },
    { id: "moche", regionId: "south-america", lon: -79.0, lat: -8.1, label: "莫切图像传统" },
    { id: "muisca", regionId: "south-america", lon: -73.8, lat: 5.0, label: "穆伊斯卡传统" },
    { id: "mapuche", regionId: "south-america", lon: -72.6, lat: -38.7, label: "马普切传统", overview: 78 },
    { id: "guarani", regionId: "south-america", lon: -48.5, lat: -24.3, label: "瓜拉尼传统" },
    { id: "yoruba-candomble", regionId: "south-america", lon: -38.5, lat: -12.9, label: "巴西坎东布雷", overview: 56 },

    // East Asia. The Japanese point marks the early textual setting at Nara.
    { id: "huaxia-ancient", regionId: "east-asia", lon: 112.5, lat: 34.6, label: "华夏古典神话", overview: 97 },
    { id: "japanese-kiki", regionId: "east-asia", lon: 135.8, lat: 34.7, label: "日本记纪神话", overview: 98 },
    { id: "ainu", regionId: "east-asia", lon: 141.3, lat: 42.6, label: "阿伊努传统" },
    { id: "naxi-dongba", regionId: "east-asia", lon: 100.2, lat: 26.9, label: "纳西东巴传承" },
    { id: "tibetan-gesar", regionId: "east-asia", lon: 98.6, lat: 31.8, label: "格萨尔口述传统" },

    // Southeast Asia, South Asia, and the Eurasian steppe.
    { id: "viet", regionId: "southeast-asia", lon: 105.9, lat: 21.0, label: "越南京族神话" },
    { id: "khmer", regionId: "southeast-asia", lon: 103.9, lat: 13.4, label: "高棉传统", overview: 74 },
    { id: "balinese", regionId: "southeast-asia", lon: 115.2, lat: -8.4, label: "巴厘印度教", overview: 68 },
    { id: "toraja", regionId: "southeast-asia", lon: 119.9, lat: -3.0, label: "托拉查阿卢克" },
    { id: "vedic", regionId: "south-asia", lon: 76.8, lat: 29.9, label: "吠陀传统", overview: 85 },
    { id: "buddhism", regionId: "south-asia", lon: 83.3, lat: 27.5, label: "佛教", overview: 73 },
    { id: "tamil-sangam", regionId: "south-asia", lon: 77.5, lat: 10.5, label: "泰米尔穆鲁干传统" },
    { id: "tengri", regionId: "central-asia", lon: 102.8, lat: 47.6, label: "腾格里信仰", overview: 82 },
    { id: "mongolian", regionId: "central-asia", lon: 109.0, lat: 48.8, label: "蒙古传统信仰" },
    { id: "kyrgyz-manas", regionId: "central-asia", lon: 72.2, lat: 42.5, label: "玛纳斯口述传统" },

    // West Asia. These use Ur, Babylon, Ugarit, Hattusha, and Dur-Untash.
    { id: "sumerian", regionId: "west-asia", lon: 46.1, lat: 31.0, label: "苏美尔传统", overview: 89 },
    { id: "babylonian", regionId: "west-asia", lon: 44.4, lat: 32.5, label: "巴比伦传统" },
    { id: "canaanite", regionId: "west-asia", lon: 35.8, lat: 35.6, label: "迦南传统" },
    { id: "hittite", regionId: "west-asia", lon: 34.6, lat: 40.0, label: "赫梯传统" },
    { id: "elamite", regionId: "west-asia", lon: 48.5, lat: 32.0, label: "埃兰传统" },

    // Africa. Nile Valley, the Ahaggar, Bandiagara, and named community centers.
    { id: "ancient-egyptian", regionId: "north-africa", lon: 31.2, lat: 29.9, label: "古埃及神话", overview: 100 },
    { id: "tamacheq", regionId: "north-africa", lon: 5.6, lat: 22.8, label: "塔马舍克传统" },
    { id: "yoruba", regionId: "west-africa", lon: 4.6, lat: 7.5, label: "约鲁巴传统", overview: 81 },
    { id: "dogon", regionId: "west-africa", lon: -3.6, lat: 14.4, label: "多贡传统" },
    { id: "dahomey-fon", regionId: "west-africa", lon: 2.0, lat: 7.2, label: "丰族传承" },
    { id: "luba", regionId: "central-africa", lon: 26.4, lat: -8.6, label: "卢巴传统", overview: 76 },
    { id: "kongolese", regionId: "central-africa", lon: 14.2, lat: -6.3, label: "刚果语社群传统" },
    { id: "maasai", regionId: "east-africa", lon: 36.8, lat: -1.9, label: "马赛传统", overview: 77 },
    { id: "ethiopian-tewahedo", regionId: "east-africa", lon: 37.5, lat: 12.6, label: "埃塞俄比亚正统教会" },
    { id: "zulu", regionId: "southern-africa", lon: 31.4, lat: -28.3, label: "祖鲁传统", overview: 79 },
    { id: "shona", regionId: "southern-africa", lon: 31.0, lat: -17.8, label: "绍纳传统" },

    // Oceania. The large ocean gaps reflect separate island traditions.
    { id: "yolngu", regionId: "oceania", lon: 136.8, lat: -12.4, label: "约尔努传统", overview: 69 },
    { id: "noongar", regionId: "oceania", lon: 115.9, lat: -32.0, label: "努恩加尔传统" },
    { id: "maori", regionId: "oceania", lon: 175.6, lat: -38.0, label: "毛利传统", overview: 83 },
    { id: "hawaiian", regionId: "oceania", lon: -155.5, lat: 19.6, label: "夏威夷原住民传统", overview: 54 },
    { id: "samoan", regionId: "oceania", lon: -170.7, lat: -14.3, label: "萨摩亚传统" },
    // Tongatapu, Rakiraki (Viti Levu), and Arno Atoll.
    { id: "tongan", regionId: "oceania", lon: -175.2, lat: -21.2, label: "汤加神话" },
    { id: "fijian", regionId: "oceania", lon: 178.2, lat: -17.4, label: "斐济原住民神话" },
    { id: "marshallese", regionId: "oceania", lon: 171.7, lat: 7.0, label: "马绍尔群岛神话" },
    { id: "rapa-nui", regionId: "oceania", lon: -109.3, lat: -27.1, label: "拉帕努伊传统", overview: 53 },

    // Europe. Medieval manuscripts, living traditions, and named ancient sites.
    { id: "irish", regionId: "western-europe", lon: -6.6, lat: 53.6, label: "爱尔兰盖尔传统", overview: 80 },
    { id: "welsh", regionId: "western-europe", lon: -4.0, lat: 52.5, label: "威尔士叙事" },
    { id: "germanic-heroic-epics-clue", regionId: "central-europe", lon: 9.4, lat: 47.4, label: "日耳曼英雄史诗", overview: 62 },
    { id: "norse", regionId: "northern-europe", lon: -20.5, lat: 64.2, label: "古诺斯神话", overview: 96 },
    { id: "finnish", regionId: "northern-europe", lon: 29.8, lat: 62.6, label: "芬兰口述传统" },
    { id: "sami", regionId: "northern-europe", lon: 27.0, lat: 69.0, label: "萨米传统" },
    { id: "getae-clue", regionId: "eastern-europe", lon: 26.8, lat: 43.8, label: "盖塔传统", overview: 84 },
    { id: "dacian-clue", regionId: "eastern-europe", lon: 23.3, lat: 45.6, label: "达契亚传统" },
    { id: "ossetian-nart", regionId: "eastern-europe", lon: 44.6, lat: 43.0, label: "奥塞梯纳尔特" },
    { id: "ancient-greek", regionId: "southern-europe", lon: 23.7, lat: 38.0, label: "古希腊神话", overview: 95 },
    { id: "roman", regionId: "southern-europe", lon: 12.5, lat: 41.9, label: "古罗马神话", overview: 90 },
    { id: "etruscan", regionId: "southern-europe", lon: 11.8, lat: 42.3, label: "伊特鲁里亚传统" },
  ],
};
