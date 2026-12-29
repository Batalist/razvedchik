# «Разведчик» © 2026 Malina Dmitry
# SPDX-License-Identifier: PolyForm-Noncommercial-1.0.0
# Свободно для некоммерческого использования, см. файл LICENSE.
"""Подготовка текста к озвучке: числа словами в нужном падеже, согласование единиц, латиница по-русски, ударения."""
import re

NOM, GEN, DAT, INS, PREP = range(5)

# ---------- числа ----------
def table(text):
    return [line.split('/') for line in text.split()]


# именительный/родительный/дательный/творительный/предложный
SIMPLE = {}
for row in table('''
ноль/нуля/нулю/нулём/нуле три/трёх/трём/тремя/трёх четыре/четырёх/четырём/четырьмя/четырёх
пять/пяти/пяти/пятью/пяти шесть/шести/шести/шестью/шести семь/семи/семи/семью/семи восемь/восьми/восьми/восемью/восьми
девять/девяти/девяти/девятью/девяти десять/десяти/десяти/десятью/десяти
двадцать/двадцати/двадцати/двадцатью/двадцати тридцать/тридцати/тридцати/тридцатью/тридцати
сорок/сорока/сорока/сорока/сорока девяносто/девяноста/девяноста/девяноста/девяноста сто/ста/ста/ста/ста
пятьдесят/пятидесяти/пятидесяти/пятьюдесятью/пятидесяти шестьдесят/шестидесяти/шестидесяти/шестьюдесятью/шестидесяти
семьдесят/семидесяти/семидесяти/семьюдесятью/семидесяти восемьдесят/восьмидесяти/восьмидесяти/восемьюдесятью/восьмидесяти
двести/двухсот/двумстам/двумястами/двухстах триста/трёхсот/трёмстам/тремястами/трёхстах
четыреста/четырёхсот/четырёмстам/четырьмястами/четырёхстах пятьсот/пятисот/пятистам/пятьюстами/пятистах
шестьсот/шестисот/шестистам/шестьюстами/шестистах семьсот/семисот/семистам/семьюстами/семистах
восемьсот/восьмисот/восьмистам/восемьюстами/восьмистах девятьсот/девятисот/девятистам/девятьюстами/девятистах'''):
    SIMPLE[row[0]] = row
for name in 'одиннадцать двенадцать тринадцать четырнадцать пятнадцать шестнадцать семнадцать восемнадцать девятнадцать'.split():
    stem = name[:-1]
    SIMPLE[name] = [name, stem + 'и', stem + 'и', name + 'ю', stem + 'и']

ONES = ['', 'один', 'два', 'три', 'четыре', 'пять', 'шесть', 'семь', 'восемь', 'девять', 'десять', 'одиннадцать',
        'двенадцать', 'тринадцать', 'четырнадцать', 'пятнадцать', 'шестнадцать', 'семнадцать', 'восемнадцать', 'девятнадцать']
TENS = ['', '', 'двадцать', 'тридцать', 'сорок', 'пятьдесят', 'шестьдесят', 'семьдесят', 'восемьдесят', 'девяносто']
HUNDREDS = ['', 'сто', 'двести', 'триста', 'четыреста', 'пятьсот', 'шестьсот', 'семьсот', 'восемьсот', 'девятьсот']
SCALES = [(10 ** 9, 'миллиард'), (10 ** 6, 'миллион'), (1000, 'тысяча')]


def one_two(n, case, gender):
    if n == 1:
        rows = {'m': 'один одного одному одним одном', 'f': 'одна одной одной одной одной', 'n': 'одно одного одному одним одном'}
    else:
        rows = {'m': 'два двух двум двумя двух', 'f': 'две двух двум двумя двух', 'n': 'два двух двум двумя двух'}
    return rows[gender].split()[case]


def below_thousand(n, case, gender):
    words = []
    if n >= 100:
        words.append(SIMPLE[HUNDREDS[n // 100]][case])
    rest = n % 100
    if rest >= 20:
        words.append(SIMPLE[TENS[rest // 10]][case])
        rest %= 10
    if rest in (1, 2):
        words.append(one_two(rest, case, gender))
    elif rest:
        words.append(SIMPLE[ONES[rest]][case])
    return words


# ---------- единицы измерения ----------
# род: 1 | 2–4 | 5+ | ед. род/дат/твор/предл | мн. дат/твор/предл
UNIT_TABLE = '''
m:световой год|световых года|световых лет|светового года|световому году|световым годом|световом году|световым годам|световыми годами|световых годах
f:световая секунда|световые секунды|световых секунд|световой секунды|световой секунде|световой секундой|световой секунде|световым секундам|световыми секундами|световых секундах
m:год|года|лет|года|году|годом|году|годам|годами|годах
m:процент|процента|процентов|процента|проценту|процентом|проценте|процентам|процентами|процентах
m:метр|метра|метров|метра|метру|метром|метре|метрам|метрами|метрах
m:километр|километра|километров|километра|километру|километром|километре|километрам|километрами|километрах
m:кредит|кредита|кредитов|кредита|кредиту|кредитом|кредите|кредитам|кредитами|кредитах
m:прыжок|прыжка|прыжков|прыжка|прыжку|прыжком|прыжке|прыжкам|прыжками|прыжках
m:сигнал|сигнала|сигналов|сигнала|сигналу|сигналом|сигнале|сигналам|сигналами|сигналах
m:вид|вида|видов|вида|виду|видом|виде|видам|видами|видах
m:образец|образца|образцов|образца|образцу|образцом|образце|образцам|образцами|образцах
m:миллион|миллиона|миллионов|миллиона|миллиону|миллионом|миллионе|миллионам|миллионами|миллионах
m:миллиард|миллиарда|миллиардов|миллиарда|миллиарду|миллиардом|миллиарде|миллиардам|миллиардами|миллиардах
f:тысяча|тысячи|тысяч|тысячи|тысяче|тысячей|тысяче|тысячам|тысячами|тысячах
f:секунда|секунды|секунд|секунды|секунде|секундой|секунде|секундам|секундами|секундах
f:минута|минуты|минут|минуты|минуте|минутой|минуте|минутам|минутами|минутах
f:система|системы|систем|системы|системе|системой|системе|системам|системами|системах
f:планета|планеты|планет|планеты|планете|планетой|планете|планетам|планетами|планетах
f:звезда|звезды|звёзд|звезды|звезде|звездой|звезде|звёздам|звёздами|звёздах
f:тонна|тонны|тонн|тонны|тонне|тонной|тонне|тоннам|тоннами|тоннах
n:место|места|мест|места|месту|местом|месте|местам|местами|местах
n:тело|тела|тел|тела|телу|телом|теле|телам|телами|телах
f:посадка|посадки|посадок|посадки|посадке|посадкой|посадке|посадкам|посадками|посадках
n:сканирование|сканирования|сканирований|сканирования|сканированию|сканированием|сканировании|сканированиям|сканированиями|сканированиях
m:час|часа|часов|часа|часу|часом|часе|часам|часами|часах
m:день|дня|дней|дня|дню|днём|дне|дням|днями|днях
m:градус|градуса|градусов|градуса|градусу|градусом|градусе|градусам|градусами|градусах
m:кельвин|кельвина|кельвинов|кельвина|кельвину|кельвином|кельвине|кельвинам|кельвинами|кельвинах
'''
UNITS, FORMS = [], {}
for line in UNIT_TABLE.split('\n'):
    if not line:
        continue
    gender, forms = line.split(':')
    unit = (gender, forms.split('|'))
    for index, form in enumerate(unit[1]):
        FORMS.setdefault(form, (unit, index))
    UNITS.append(unit)
UNIT_RE = '|'.join(sorted(map(re.escape, FORMS), key=len, reverse=True))

GEN_WORDS = {'до', 'от', 'около', 'более', 'менее', 'больше', 'меньше', 'свыше', 'из', 'у', 'без', 'после', 'порядка',
             'радиусе', 'расстоянии', 'удалении', 'пределах'}
FILLERS = r'(?:всего|примерно|лишь|почти|целых|каких-то|аж|приблизительно)'


def paucal(n):
    if 11 <= n % 100 <= 14:
        return 2
    return 0 if n % 10 == 1 else 1 if 2 <= n % 10 <= 4 else 2


def agreed(n, case, unit):
    """форма единицы после целого числа"""
    forms = unit[1]
    single = n % 10 == 1 and n % 100 != 11
    if case == NOM:
        return forms[paucal(n)]
    if single:
        return forms[{GEN: 3, DAT: 4, INS: 5, PREP: 6}[case]]
    return forms[{GEN: 2, DAT: 7, INS: 8, PREP: 9}[case]]


def number(n, case=NOM, gender='m'):
    if n == 0:
        return SIMPLE['ноль'][case]
    if n >= 10 ** 12:
        return ' '.join(number(int(d)) for d in str(n))
    words = []
    for size, name in SCALES:
        part = n // size
        if part:
            unit = FORMS[name][0]
            # «тысяча двести», а не «одна тысяча двести»
            if not (part == 1 and size == 1000):
                words += below_thousand(part, case, unit[0])
            words.append(agreed(part, case, unit))
            n %= size
    words += below_thousand(n, case, gender)
    return ' '.join(words)


def case_of(before, index, unit):
    """падеж по форме самой единицы и слову перед числом"""
    word = re.search(r'([а-яё]+)\s+(?:' + FILLERS + r'\s+)*$', before, re.I)
    word = word.group(1).lower() if word else ''
    if index == 9:
        return PREP
    if index == 8:
        return INS
    if index == 7:
        return DAT
    if word in GEN_WORDS:
        return GEN
    if word == 'к':
        return DAT
    if word in ('в', 'на', 'о') and index == 6:
        return PREP
    # «в 5 св. лет» — это «в пяти световых годах»
    if word == 'в' and unit[1][0] in ('световой год', 'километр'):
        return PREP
    return NOM


def whole(m):
    unit, index = FORMS[m.group(2)]
    n = int(m.group(1))
    case = case_of(m.string[:m.start()], index, unit)
    words = number(n, case, unit[0])
    noun = agreed(n, case, unit)
    # винительный женского рода: «одну минуту», «21 тонну»
    if case == NOM and unit[0] == 'f' and n % 10 == 1 and n % 100 != 11 and index == 4 and re.search(r'[ую]$', unit[1][0][:-1] + 'у'):
        acc = unit[1][0][:-1] + ('у' if unit[1][0].endswith('а') else 'ю')
        if m.group(2) == acc:
            words, noun = words.replace('одна', 'одну'), acc
    return words + ' ' + noun


def fraction(m):
    head, tail, name = m.group(1), m.group(2), m.group(3)
    tail = tail.rstrip('0')
    unit = FORMS[name][0] if name else None
    if not tail:
        return head + (' ' + name if name else '')
    if tail == '5' and int(head) == 1 and unit:
        word = re.search(r'([а-яё]+)\s+$', m.string[:m.start()], re.I)
        if word and word.group(1).lower() in GEN_WORDS:
            return 'полутора ' + unit[1][2]
        return ('полторы ' if unit[0] == 'f' else 'полтора ') + unit[1][3]
    word = re.search(r'([а-яё]+)\s+$', m.string[:m.start()], re.I)
    if word and word.group(1).lower() in GEN_WORDS:
        single = lambda x: x % 10 == 1 and x % 100 != 11
        text = (number(int(head), GEN, 'f') + (' целой ' if single(int(head)) else ' целых ') + number(int(tail), GEN, 'f') + ' ' +
                ('десят' if len(tail) == 1 else 'сот') + ('ой' if single(int(tail)) else 'ых'))
        return text + (' ' + unit[1][3] if unit else '')
    parts = ['целая', 'десятая', 'сотая'] if int(head) % 10 == 1 and int(head) % 100 != 11 else ['целых', 'десятых', 'сотых']
    last = int(tail) % 10 == 1 and int(tail) % 100 != 11
    share = ('десятая' if len(tail) == 1 else 'сотая') if last else ('десятых' if len(tail) == 1 else 'сотых')
    text = number(int(head), NOM, 'f') + ' ' + parts[0] + ' ' + number(int(tail), NOM, 'f') + ' ' + share
    return text + (' ' + unit[1][3] if unit else '')


def acc_units(text):
    # «минуту», «тысячу», «тонну» после числа
    for gender, forms in UNITS:
        if gender == 'f' and forms[0].endswith('а'):
            acc = forms[0][:-1] + 'у'
            FORMS.setdefault(acc, ((gender, forms), 4))


acc_units('')
UNIT_RE = '|'.join(sorted(map(re.escape, FORMS), key=len, reverse=True))

# ---------- латиница: названия систем и обозначения ----------
LETTERS = dict(zip('abcdefghijklmnopqrstuvwxyz', [
    'эй', 'би', 'си', 'ди', 'и', 'эф', 'джи', 'эйч', 'ай', 'джей', 'кей', 'эл', 'эм', 'эн', 'оу', 'пи', 'кью', 'ар',
    'эс', 'ти', 'ю', 'ви', 'дабл ю', 'экс', 'уай', 'зед']))
WORDS = {
    'hip': 'хип', 'hd': 'эйч ди', 'sector': 'сектор', 'pleiades': 'плеяды', 'col': 'кол', 'elite': 'элит', 'dangerous': 'дэйнджерэс',
    'merope': 'меропа', 'maia': 'майя', 'sol': 'сол', 'colonia': 'колония', 'synuefe': 'синуэфе', 'nebula': 'небула',
    'atlas': 'атлас', 'delphi': 'дельфы', 'pleione': 'плейона', 'canonn': 'канон', 'crater': 'крэйтер',
    'guardian': 'гардиан', 'thargoid': 'таргоид', 'colony': 'колони',
    'edsm': 'и ди эс эм', 'lite': 'лайт', 'edge': 'эдж', 'chrome': 'хром', 'microsoft': 'майкрософт', 'google': 'гугл', 'spansh': 'спанш', 'station': 'стэйшн', 'port': 'порт', 'dock': 'док',
}
WORDS.update({
    # корабли и частые названия: читаются как в английском, а не по буквам
    'sidewinder': 'сайдвайндер', 'eagle': 'игл', 'hauler': 'холер', 'adder': 'аддер', 'viper': 'вайпер', 'cobra': 'кобра',
    'type': 'тайп', 'transporter': 'транспортер', 'dolphin': 'долфин', 'asp': 'асп', 'explorer': 'эксплорер', 'vulture': 'вальчер',
    'imperial': 'империал', 'clipper': 'клиппер', 'federal': 'федерал', 'dropship': 'дропшип', 'orca': 'орка', 'heavy': 'хэви',
    'python': 'пайтон', 'beluga': 'белуга', 'liner': 'лайнер', 'lance': 'ланс', 'de': 'дэ', 'corvette': 'корвет', 'cutter': 'каттер',
    'diamondback': 'даймондбэк', 'scout': 'скаут', 'courier': 'курьер', 'assault': 'эссолт', 'ship': 'шип', 'gunship': 'ганшип',
    'keelback': 'килбэк', 'defender': 'дефендер', 'krait': 'крэйт', 'alliance': 'элайанс', 'chieftain': 'чифтен',
    'crusader': 'крусейдер', 'challenger': 'челленджер', 'mamba': 'мамба', 'mandalay': 'мандалэй', 'corsair': 'корсар',
    'panther': 'пантер', 'prospector': 'проспектор', 'caspian': 'каспиан', 'kestrel': 'кестрел', 'lynx': 'линкс',
    'highliner': 'хайлайнер', 'copperhead': 'копперхед', 'fighter': 'файтер',
    'odyssey': 'одиссей', 'horizons': 'хорайзонс', 'federation': 'федерейшн', 'empire': 'эмпайр', 'fuel': 'фьюэл',
    'rats': 'рэтс', 'interceptor': 'интерсептор', 'technology': 'текнолоджи', 'jameson': 'джеймсон', 'angels': 'эйнджелс',
    'aislings': 'эшлингс', 'frontier': 'фронтир', 'union': 'юнион', 'party': 'парти', 'anarchist': 'анаркист',
})
PAIRS = [('sch', 'ш'), ('tch', 'ч'), ('sh', 'ш'), ('ch', 'ч'), ('th', 'т'), ('ph', 'ф'), ('kh', 'х'), ('zh', 'ж'),
         ('ck', 'к'), ('qu', 'кв'), ('oo', 'у'), ('ee', 'и'), ('ya', 'я'), ('yu', 'ю'), ('yo', 'йо'), ('ye', 'е')]
SINGLE = dict(zip('abcdefghijklmnopqrstuvwxyz', [
    'а', 'б', 'к', 'д', 'е', 'ф', 'г', 'х', 'и', 'дж', 'к', 'л', 'м', 'н', 'о', 'п', 'к', 'р', 'с', 'т', 'у', 'в', 'в',
    'кс', 'и', 'з']))

# слова игры, в которых голос ставит ударение неверно или неуверенно: + стоит перед ударной гласной
STRESS = [(r'\b([Тт])аргоид', r'\1арг+оид'), (r'\b([Бб])арнакл', r'\1арн+акл')]


def latin(m):
    word = m.group(0)
    low = word.lower()
    if low in WORDS:
        return WORDS[low]
    # короткие сокращения и одиночные буквы читаются по буквам
    if len(word) == 1 or (word.isupper() and len(word) <= 3) or not re.search('[aeiouy]', low):
        return ' '.join(LETTERS[c] for c in low)
    out, i = '', 0
    while i < len(low):
        for pair, ru in PAIRS:
            if low.startswith(pair, i):
                out += ru
                i += len(pair)
                break
        else:
            out += SINGLE[low[i]]
            i += 1
    return out


def abbreviations(text):
    text = re.sub(r'св\.\s*сек(?:унд\w*)?\.?', 'световых секунд', text)
    text = re.sub(r'св\.\s*годах', 'световых годах', text)
    text = re.sub(r'св\.\s*(?:лет|года?)', 'световых лет', text)
    text = re.sub(r'(\d)\s*%', r'\1 процентов', text)
    text = re.sub(r'\bкр\b\.?', 'кредитов', text)
    text = re.sub(r'\bмлн\b\.?', 'миллионов', text)
    text = re.sub(r'\bмлрд\b\.?', 'миллиардов', text)
    text = re.sub(r'\bтыс\b\.?', 'тысяч', text)
    text = re.sub(r'(\d)\s*g\b', r'\1 же', text)
    # «Mk II» — это «марк два»
    roman = {'I': 1, 'II': 2, 'III': 3, 'IV': 4, 'V': 5}
    text = re.sub(r'\bMk\.?\s*(III|II|IV|I|V)\b', lambda m: 'марк ' + number(roman[m.group(1)]), text)
    text = re.sub(r"(?<=[A-Za-z])['’]s\b", 's', text)
    # температура, расстояния и массы: сокращения разворачиваются, чтобы число согласовалось
    text = re.sub(r'(?<![\w\d])[-−](?=\d+(?:[.,]\d+)?\s*°)', 'минус ', text)
    text = re.sub(r'(\d)\s*°\s*[CС](?![A-Za-zА-Яа-я])', r'\1 градусов', text)
    text = re.sub(r'([Тт]емпература\w*\s+\d+)\s*K\b', r'\1 кельвинов', text)
    text = re.sub(r'(\d)\s*км/с(?![а-яё])', r'\1 километров в секунду', text)
    text = re.sub(r'(\d)\s*м/с(?![а-яё])', r'\1 метров в секунду', text)
    text = re.sub(r'(\d)\s*км(?![а-яё/])', r'\1 километров', text)
    text = re.sub(r'(\d)\s*м(?![а-яё/\w])', r'\1 метров', text)
    text = re.sub(r'(\d)\s*т(?![а-яё\w]|\.\s*[а-яё]\.)', r'\1 тонн', text)
    # классы звёзд читаются по-русски, в том числе перечнем
    stars = dict(zip('KGBFOAM', 'ка же бэ эф о а эм'.split()))
    return re.sub(r'(класс\w*\s+)([KGBFOAM](?:\s*,\s*[KGBFOAM])*)\b',
                  lambda m: m.group(1) + re.sub(r'[KGBFOAM]', lambda x: stars[x.group(0)], m.group(2)), text)


# ---------- даты ----------
MONTHS = 'января февраля марта апреля мая июня июля августа сентября октября ноября декабря'.split()
ORDINALS = ('первое второе третье четвёртое пятое шестое седьмое восьмое девятое десятое одиннадцатое двенадцатое '
            'тринадцатое четырнадцатое пятнадцатое шестнадцатое семнадцатое восемнадцатое девятнадцатое').split()


def ordinal(n, genitive):
    """порядковое число от 1 до 99: «двадцать седьмое», «двадцать седьмого»"""
    words = []
    if n >= 20:
        if not n % 10:
            word = {20: 'двадцатое', 30: 'тридцатое', 40: 'сороковое', 50: 'пятидесятое', 60: 'шестидесятое',
                    70: 'семидесятое', 80: 'восьмидесятое', 90: 'девяностое'}[n]
        else:
            words.append(TENS[n // 10])
            word = ORDINALS[n % 10 - 1]
    else:
        word = ORDINALS[n - 1]
    if genitive:
        word = 'третьего' if word == 'третье' else word[:-2] + 'ого'
    return ' '.join(words + [word])


def year_of(n):
    """год в родительном падеже: «три тысячи триста двенадцатого»"""
    if n % 100:
        head = n - n % 100
        return ((number(head) + ' ') if head else '') + ordinal(n % 100, True)
    if n % 1000:
        hundred = ['', 'сотого', 'двухсотого', 'трёхсотого', 'четырёхсотого', 'пятисотого', 'шестисотого',
                   'семисотого', 'восьмисотого', 'девятисотого'][n % 1000 // 100]
        return number(n - n % 1000) + ' ' + hundred
    return ['тысячного', 'двухтысячного', 'трёхтысячного', 'четырёхтысячного'][n // 1000 - 1]


def dates(text):
    def numeric(m):
        day, month = int(m.group(1)), int(m.group(2))
        if not (1 <= day <= 31 and 1 <= month <= 12):
            return m.group(0)
        return str(day) + ' ' + MONTHS[month - 1] + ' ' + m.group(3) + ' года'

    def spoken(m):
        day = int(m.group(1))
        if not 1 <= day <= 31:
            return m.group(0)
        before = m.string[:m.start()]
        word = re.search(r'([а-яё]+)\s+$', before, re.I)
        word = word.group(1).lower() if word else ''
        if word == 'к':
            out = ordinal(day, True)
            out = out[:-3] + ('ему' if out.endswith('его') else 'ому')
        else:
            nominative = word in ('сегодня', 'это', 'на', 'за', 'по') or re.search(r'[:—]\s*$', before)
            out = ordinal(day, not nominative)
        out += ' ' + m.group(2)
        if m.group(3):
            out += ' ' + year_of(int(m.group(3))) + ' года'
        return out

    text = re.sub(r'\b(\d{1,2})\.(\d{2})\.([1-4]\d{3})\b(?:\s*(?:года\b|г\.))?', numeric, text)
    text = re.sub(r'\b(\d{1,2})\s+(' + '|'.join(MONTHS) + r')(?![а-яё])(?:\s+([1-4]\d{3})\s+года\b)?', spoken, text)

    # «в 3301 году», «с 2020 года», «на 3312 год»
    def year(m):
        before, n, form = m.group(1) or '', int(m.group(2)), m.group(3)
        head = year_of(n).split(' ')
        last = head[-1]
        third = last == 'третьего'
        if form == 'года':
            end = last
        elif form == 'году':
            dative = before.strip().lower() == 'к'
            end = ('третьему' if dative else 'третьем') if third else last[:-3] + ('ому' if dative else 'ом')
        else:
            stressed = last[:-3].endswith(('втор', 'шест', 'седьм', 'восьм', 'сороков'))
            end = 'третий' if third else last[:-3] + ('ой' if stressed else 'ый')
        return before + ' '.join(head[:-1] + [end]) + ' ' + form

    return re.sub(r'(\b[Кк]\s+)?\b([1-4]\d{3})\s+(года|году|год)(?![а-яё])', year, text)


def prepare(text):
    text = re.sub(r'[*_#`<>]', ' ', text)
    text = re.sub(r'(?<=\d)[\u00a0\u202f](?=\d{3})', '', text)
    text = re.sub(r'(?<![\w\d-])(\d{1,3}(?: \d{3})+)(?![\d-])', lambda m: m.group(1).replace(' ', ''), text)
    text = dates(abbreviations(text))
    # адреса сайтов и имя файла запуска: точку нужно произнести
    text = re.sub(r'(?<=[A-Za-z])\.(?=[A-Za-z])|\.(?=bat\b)', ' точка ', text)
    text = re.sub(r'\bPleiades Sector\b', 'сектор Плеяд', text)
    text = re.sub(r'\bCol (\d+) Sector\b', r'сектор Кол \1', text)
    # дефис в обозначениях вроде GW-W c1-15 — это пауза, а не минус
    text = re.sub(r'(?<=[A-Za-z0-9])-(?=[A-Za-z0-9])', ' ', text)
    text = re.sub(r'(?<=[A-Za-z])(?=\d)|(?<=\d)(?=[A-Za-z])', ' ', text)
    text = re.sub(r'(\d+)[.,](\d+)(?:\s+(' + UNIT_RE + r')(?![а-яё]))?', fraction, text)
    text = re.sub(r'(\d+)\s+(' + UNIT_RE + r')(?![а-яё])', whole, text)
    # «21 водный мир», «1 землеподобная планета»: род по прилагательному
    text = re.sub(r'\d+(?=\s+[а-яё]+(?:ая|яя)\b)', lambda m: number(int(m.group(0)), NOM, 'f'), text)

    def bare(m):
        before = m.string[:m.start()]
        word = re.search(r'([а-яё]+)\s+$', before, re.I)
        return number(int(m.group(0)), GEN if word and word.group(1).lower() in ('до', 'от', 'около', 'более', 'менее') else NOM)

    text = re.sub(r'\d+', bare, text)
    text = re.sub(r'[A-Za-z]+', latin, text)
    for pattern, stressed in STRESS:
        text = re.sub(pattern, stressed, text)
    return re.sub(r'\s+', ' ', text).strip()
