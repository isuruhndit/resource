const toSinhala = (() => {
  const words = {
    ayubowan: "ආයුබෝවන්", aayubowan: "ආයුබෝවන්", kohomada: "කොහොමද",
    sinhala: "සිංහල", lanka: "ලංකා", lankawa: "ලංකාව", mama: "මම",
    oyata: "ඔයාට", oya: "ඔයා", api: "අපි", ape: "අපේ", mage: "මගේ",
    hodai: "හොඳයි", hondai: "හොඳයි", honda: "හොඳ", bohoma: "බොහොම",
    sthuthi: "ස්තූතියි", stuti: "ස්තුතියි", istuti: "ස්තුතියි", ස්තුතියි: "ස්තුතියි",
    meka: "මේක", me: "මේ", eka: "එක", lassanai: "ලස්සනයි", lassana: "ලස්සන",
    godak: "ගොඩක්", kiyala: "කියලා", karanna: "කරන්න", puluwan: "පුළුවන්",
    na: "නෑ", nae: "නෑ", naha: "නැහැ", nehe: "නැහැ", innawa: "ඉන්නවා",
    thiyenawa: "තියෙනවා", gihin: "ගිහින්", wenna: "වෙන්න", balanna: "බලන්න",
    adarei: "ආදරෙයි", suba: "සුබ", udasanak: "උදෑසනක්", dawasak: "දවසක්",
    den: "දැන්", dan: "දැන්", igena: "ඉගෙන", ganna: "ගන්න", widiya: "විදිය",
    paadama: "පාඩම", wisthara: "විස්තර", vistara: "විස්තර"
  };
  const vowels = {
    a: ["අ", ""], aa: ["ආ", "ා"], ae: ["ඇ", "ැ"], aae: ["ඈ", "ෑ"],
    i: ["ඉ", "ි"], ii: ["ඊ", "ී"], ee: ["ඊ", "ී"], u: ["උ", "ු"],
    uu: ["ඌ", "ූ"], oo: ["ඕ", "ෝ"], e: ["එ", "ෙ"], ei: ["ඒ", "ේ"],
    ai: ["ඓ", "ෛ"], o: ["ඔ", "ො"], au: ["ඖ", "ෞ"]
  };
  const consonants = {
    k: "ක", kh: "ඛ", g: "ග", gh: "ඝ", ng: "ං", ch: "ච", j: "ජ",
    ny: "ඤ", t: "ට", th: "ත", d: "ඩ", dh: "ද", n: "න",
    p: "ප", ph: "ඵ", b: "බ", bh: "භ", m: "ම", y: "ය", r: "ර",
    l: "ල", v: "ව", w: "ව", sh: "ශ", s: "ස", h: "හ", f: "ෆ",
    tt: "ට්ට", dd: "ඩ්ඩ", lh: "ළ", ndh: "ඳ", mb: "ඹ", ngk: "ඞ්ක"
  };
  const ordered = (table) => Object.keys(table).sort((a, b) => b.length - a.length);
  const vowelKeys = ordered(vowels);
  const consonantKeys = ordered(consonants);
  const match = (keys, word, index) => keys.find((key) => word.startsWith(key, index));

  function convertWord(raw) {
    const word = raw.toLowerCase();
    if (Object.hasOwn(words, word)) return words[word];
    let result = "";
    let index = 0;
    while (index < word.length) {
      const vowel = match(vowelKeys, word, index);
      if (vowel) {
        result += vowels[vowel][0];
        index += vowel.length;
        continue;
      }
      const consonant = match(consonantKeys, word, index);
      if (!consonant) return raw;
      index += consonant.length;
      if (consonant === "ng") {
        result += consonants.ng;
        continue;
      }
      const followingVowel = match(vowelKeys, word, index);
      result += consonants[consonant] + (followingVowel ? vowels[followingVowel][1] : "්");
      index += followingVowel?.length ?? 0;
    }
    return result;
  }

  return (value) => value.replace(/\b[A-Za-z]+\b/g, convertWord);
})();
