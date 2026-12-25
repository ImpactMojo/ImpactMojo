#!/usr/bin/env python3
"""Build the data analysis workbook that the handouts page offers.

    pip install xlsxwriter openpyxl scipy numpy statsmodels     (and LibreOffice)
    python3 scripts/data-workbook/build.py            # write it
    python3 scripts/data-workbook/build.py --verify   # recalculate and compare

Every answer in the workbook is a live formula over published figures in
data/practice/. It is written twice: LibreOffice calculates the first copy and
its answers are stored in the second, so a phone or a previewer that does not
calculate still shows them. --verify compares those answers with scipy and
statsmodels. Not run in CI, which has neither LibreOffice nor the packages.
"""
import csv, subprocess, sys, tempfile
from pathlib import Path
import openpyxl, xlsxwriter
from xlsxwriter.utility import xl_rowcol_to_cell as rc, xl_cell_to_rowcol as un

ROOT = Path(__file__).resolve().parent.parent.parent
P = ROOT / 'data/practice'
OUT = ROOT / 'Handouts/Data and Technology Track/Data Analysis - Examples and Templates/data-analysis-workbook.xlsx'
D = list(csv.DictReader(open(P / 'nfhs6-districts.csv')))
G = list(csv.DictReader(open(P / 'gdp-growth-south-asia.csv')))
H = list(csv.DictReader(open(P / 'hdi-south-asia-2025.csv')))
COLS = [('schooling10_women', 'Women with 10 or more years of schooling'), ('internet_women', 'Women who have ever used the internet'),
        ('child_marriage', 'Women aged 20-24 married before 18'), ('stunted', 'Children under 5 who are stunted'),
        ('anc4', 'Mothers with 4 or more antenatal visits'), ('institutional_birth', 'Births in a health facility'),
        ('hygienic', 'Women 15-24 using hygienic period protection'), ('bank_women', 'Women with a bank account they use'),
        ('mobile_women', 'Women with a mobile phone they use'), ('tobacco_men', 'Men who use tobacco')]
NAMES = [n for _, n in COLS]
STUNT, SCHOOL, MARR = NAMES[3], NAMES[0], NAMES[2]
REG = ['North', 'Central', 'East', 'Northeast', 'West', 'South']
R0, R1 = 6, 5 + len(D)                      # first and last row of the district table, as Excel numbers them
LAST = chr(ord('D') + len(COLS) - 1)
RNG = f'Data!$D${R0}:${LAST}${R1}'
HDR = f'Data!$D$5:${LAST}$5'
col = lambda c: f'INDEX({RNG},0,MATCH({c},{HDR},0))'
REGS = f'Data!$C${R0}:$C${R1}'


def write(path, known):
    wb = xlsxwriter.Workbook(str(path))
    wb.set_properties({'title': 'Data analysis workbook', 'author': 'ImpactMojo', 'comments': 'CC BY-NC-ND 4.0'})
    B = {'font_name': 'Calibri', 'font_size': 11, 'valign': 'top', 'font_color': '#16181B'}
    F = lambda **k: wb.add_format({**B, **k})
    f = dict(h1=F(font_name='Georgia', font_size=20, bold=True), q=F(font_name='Georgia', font_size=12, text_wrap=True), p=F(text_wrap=True), hw=F(text_wrap=True, indent=1, align='left', font_color='#3E4349'), thi=F(bold=True, indent=1, align='left', bottom=1, bg_color='#EFEBE0'), thr=F(bold=True, align='right', text_wrap=True, bottom=1, bg_color='#EFEBE0'),
             h2=F(bold=True, font_size=12, bottom=2), th=F(bold=True, text_wrap=True, bottom=1, bg_color='#EFEBE0'), b=F(bold=True), t=F(),
             n0=F(num_format='#,##0'), n1=F(num_format='0.0'), n2=F(num_format='0.00'), n3=F(num_format='0.000'), n4=F(num_format='0.0000'),
             p4=F(num_format='[<0.0001]"below 0.0001";0.0000'), pc=F(num_format='0.0%'), yr=F(num_format='0', align='right'), rt=F(align='right'),
             how=F(font_name='Consolas', font_size=9, font_color='#5A5F66', text_wrap=True), note=F(italic=True, font_color='#5A5F66', text_wrap=True),
             inp=F(bg_color='#FFF3C4', border=1, border_color='#C9A227', font_color='#0B4F7A', bold=True, text_wrap=True),
             inn=F(bg_color='#FFF3C4', border=1, border_color='#C9A227', font_color='#0B4F7A', bold=True, num_format='0.0##'),
             say=F(font_name='Georgia', font_size=12, text_wrap=True, bg_color='#E3F0E6', border=1, border_color='#9DBFA5', valign='vcenter'),
             cell=F(border=1, border_color='#B8B4A8', text_wrap=True), link=F(font_color='#0369A1', underline=1))
    sh, charts = {}, []

    def sheet(name, title, question, change, widths, tab):
        w = wb.add_worksheet(name); sh[name] = w
        w.hide_gridlines(2); w.set_tab_color(tab); w.set_landscape() if name in ('Data', 'ANOVA', 'Smoothing', 'Index', 'Histogram', 'Analysis plan') else w.set_portrait(); w.set_paper(9); w.fit_to_pages(1, 0 if name == 'Data' else 1); w.cw = sum(widths[:6]); w.set_margins(.5, .5, .6, .6)
        w.set_footer('&L&9ImpactMojo data analysis workbook&R&9&A, page &P of &N')
        w.set_column(0, 0, 2)
        for i, x in enumerate(widths): w.set_column(i + 1, i + 1, x)
        w.write('B1', title, f['h1']); w.set_row(0, 30)
        w.merge_range('B2:G2', question, f['q']); w.set_row(1, 36)
        if change: w.merge_range('B3:G3', change, f['p']); w.set_row(2, 34)
        return w

    def fx(w, cell, formula, fmt):
        v = known.get((w.get_name(), cell), ('#N/A' if 'NA()' in formula else '') if known else 0)
        w.write_formula(cell, formula, f[fmt] if isinstance(fmt, str) else fmt, v)

    def pick(w, cell, value, source):
        w.write(cell, value, f['inp']); w.data_validation(cell, {'validate': 'list', 'source': source})

    def table(w, row, rows, head=('Measure', 'Value', 'Formula in words'), wide=0):
        """rows: label, formula, format, how it is worked out. Returns {label: cell}."""
        for i, h in enumerate(head): w.write(row - 1, 1 + i, h, f[('th', 'thr', 'thi')[i]])
        if wide: w.merge_range(row - 1, 3, row - 1, wide, head[2], f['thi'])
        at = {}
        for k, (label, formula, fmt, how) in enumerate(rows):
            r = row + k
            w.write(r, 1, label, f['t']); at[label] = f'C{r + 1}'
            fx(w, f'C{r + 1}', formula(at) if callable(formula) else formula, fmt); w.merge_range(r, 3, r, wide, how, f['hw']) if wide else w.write(r, 3, how, f['hw'])
        return at

    def say(w, r, formula, height=58):
        w.merge_range(f'B{r}:G{r}', '', f['say']); w.set_row(r - 1, height); fx(w, f'B{r}', formula, 'say')

    def care(w, r, lines):
        w.write(f'B{r}', 'Before you rely on it', f['h2'])
        for i, x in enumerate(lines):
            w.merge_range(f'B{r + 1 + i}:G{r + 1 + i}', x, f['p']); w.set_row(r + i, 15.5 * (1 + int(len(x) // (w.cw * 1.02))))

    # ---- contents
    w = sheet('Start here', 'Data analysis workbook', 'Twelve sheets for the calculations a development programme needs most often. Each one starts from published figures, shows its working, and states the answer in a sentence.', '', [30, 74, 12, 12, 12, 12], '#16181B')
    w.write('B4', 'Sheet', f['th']); w.write('C4', 'The question it answers', f['th'])
    toc = [('Data', 'The 715 districts the statistics sheets use'), ('Describe', 'What is typical, and how much do districts differ?'),
           ('Histogram', 'What shape does the spread take?'), ('Correlation', 'Do two things rise and fall together?'),
           ('Regression', 'How much does one change with the other, and does that hold when a third is added?'),
           ('T-test', 'Do two regions differ? Did districts change between two surveys?'), ('F-test', 'Is one region more uneven than another?'),
           ('ANOVA', 'Do six regions differ from one another?'), ('Smoothing', 'What is the trend under a jumpy yearly series?'),
           ('Index', 'How do several measures become one score?'), ('Attributable risk', 'How much illness would a vaccine prevent?'),
           ('Analysis plan', 'What will you calculate, decided before the data arrive?')]
    for i, (a, b) in enumerate(toc): w.write_url(4 + i, 1, f"internal:'{a}'!A1", f['link'], a); w.write(4 + i, 2, b, f['p'])
    w.write('B19', 'How to use it', f['h2'])
    for i, x in enumerate(['Yellow cells are yours to change. Pick another measure, region or country and every answer and chart follows.',
                           'Click any number to see its formula. The column beside it says the same thing in words.',
                           'To use your own data, paste it over the table on the Data sheet, keep one row for each unit, and rename the columns.',
                           'It opens in Excel, LibreOffice and Google Sheets.']):
        w.merge_range(f'B{20 + i}:C{20 + i}', x, f['p']); w.set_row(19 + i, 31 if len(x) > 105 else 16)
    w.write('B25', 'Where the figures come from', f['h2'])
    src = [('District figures', 'National Family Health Survey 2023-24 (NFHS-6), district fact sheets, International Institute for Population Sciences and Ministry of Health and Family Welfare, India. 715 districts. The 2019-21 stunting column is the NFHS-5 figure printed beside the new one in the same sheet.'),
           ('Economic growth', 'World Bank, World Development Indicators, GDP growth (annual %), NY.GDP.MKTP.KD.ZG, updated 16 December 2026. CC BY 4.0.'),
           ('Human development', 'UNDP, Human Development Report 2026, composite indices time series, year 2025. CC BY 3.0 IGO.'),
           ('Rotavirus trial', 'Bhandari N, Rongsen-Chandola T, Bavdekar A, and others. Lancet 2014;383:2136-43. doi.org/10.1016/S0140-6736(13)62630-6'),
           ('Rotavirus coverage', 'NFHS-6 India fact sheet, May 2026, indicator 53.')]
    for i, (a, b) in enumerate(src): w.write(25 + i, 1, a, f['b']); w.write(25 + i, 2, b, f['p']); w.set_row(25 + i, 62 if len(b) > 200 else 32)
    w.merge_range('B32:C32', 'ImpactMojo, www.impactmojo.in. Share it with credit under CC BY-NC-ND 4.0. The figures belong to the sources above and carry their own terms.', f['note']); w.set_row(31, 32)

    # ---- data
    w = sheet('Data', 'District data', 'One row for each of 715 districts of India. Every figure is a percentage, as printed in the district fact sheets of NFHS-6 (2023-24).', 'The regions are the six that NFHS reports use. An empty cell is a figure the sheet does not give.', [24, 11] + [14] * 11, '#8C8A82')
    w.set_column('A:A', 26); w.set_column('B:B', 26)
    for i, h in enumerate(['State or union territory', 'District', 'Region', *NAMES, 'Children under 5 who are stunted, 2019-21']): w.write(4, i, h, f['th'])
    w.set_row(4, 78)
    for i, d in enumerate(D):
        r = R0 - 1 + i
        w.write_row(r, 0, [d['state'], d['district'], d['region']], f['t'])
        for j, (k, _) in enumerate(COLS): w.write_number(r, 3 + j, float(d[k]), f['n1'])
        if d['stunted_2019'] != '': w.write_number(r, 3 + len(COLS), float(d['stunted_2019']), f['n1'])
    w.autofilter(4, 0, R1 - 1, 3 + len(COLS)); w.freeze_panes(5, 2); w.repeat_rows(4)
    S19 = f'Data!${chr(ord(LAST) + 1)}${R0}:${chr(ord(LAST) + 1)}${R1}'
    SRC = '=' + HDR
    std = [34, 16, 46, 14, 14, 14]

    # ---- describe
    w = sheet('Describe', 'Describe one measure', 'What is a typical district, and how far do districts sit from it?', 'Choose a measure in the yellow cell.', std, '#0369A1')
    w.write('B5', 'Measure (%)', f['b']); w.merge_range('C5:D5', '', f['inp']); pick(w, 'C5', STUNT, SRC); w.set_row(4, 18); X = col('$C$5')
    a = table(w, 7, [('Districts', f'=COUNT({X})', 'n0', 'How many districts have a figure'), ('Mean', f'=AVERAGE({X})', 'n2', 'Add them all and divide by how many'),
        ('Median', f'=MEDIAN({X})', 'n2', 'The middle district once they are in order'), ('Standard deviation', f'=STDEV({X})', 'n2', 'The usual distance from the mean, dividing by n minus 1'),
        ('Variance', f'=VAR({X})', 'n2', 'The standard deviation squared'), ('Lowest', f'=MIN({X})', 'n1', ''), ('First quartile', f'=QUARTILE({X},1)', 'n2', 'A quarter of districts are below this'),
        ('Third quartile', f'=QUARTILE({X},3)', 'n2', 'A quarter of districts are above this'), ('Highest', f'=MAX({X})', 'n1', ''),
        ('Middle half spans', lambda a: f"={a['Third quartile']}-{a['First quartile']}", 'n2', 'Third quartile minus first quartile'),
        ('Skewness', f'=SKEW({X})', 'n3', 'Above 0: a longer tail of high values. Below 0: of low ones'),
        ('Standard error of the mean', lambda a: f"={a['Standard deviation']}/SQRT({a['Districts']})", 'n3', 'Standard deviation divided by the square root of n')])
    say(w, 21, f'="In the middle district the figure is "&TEXT({a["Median"]},"0.0")&"%. Half of all districts lie between "&TEXT({a["First quartile"]},"0.0")&"% and "&TEXT({a["Third quartile"]},"0.0")&"%. The lowest is "&TEXT({a["Lowest"]},"0.0")&"% ("&IF(COUNTIF({X},{a["Lowest"]})>1,COUNTIF({X},{a["Lowest"]})&" districts",INDEX(Data!$B${R0}:$B${R1},MATCH({a["Lowest"]},{X},0)))&") and the highest "&TEXT({a["Highest"]},"0.0")&"% ("&IF(COUNTIF({X},{a["Highest"]})>1,COUNTIF({X},{a["Highest"]})&" districts",INDEX(Data!$B${R0}:$B${R1},MATCH({a["Highest"]},{X},0)))&")."')
    care(w, 23, ['This is the mean of districts, each counted once. It is not the national rate, because districts differ in population.',
                 'Report the median and the quartiles when the skewness is well away from 0. The mean is pulled towards the long tail.',
                 'Each figure is itself a survey estimate with a margin of error, and the margin is wide in small districts.'])

    # ---- histogram
    w = sheet('Histogram', 'Histogram', 'What shape does the spread take: one hump, two, or a long tail?', 'Choose a measure and the width of each bar.', [16, 14, 14, 14, 14, 40], '#0369A1')
    w.write('B5', 'Measure (%)', f['b']); w.merge_range('C5:E5', '', f['inp']); pick(w, 'C5', STUNT, SRC); w.write('B6', 'Bar width', f['b']); w.write('C6', 5, f['inn'])
    w.data_validation('C6', {'validate': 'list', 'source': [2, 2.5, 4, 5, 10]}); X = col('$C$5')
    for i, h in enumerate(['From', 'Up to', 'Districts', 'Share']): w.write(7, 1 + i, h, f['thr'])
    N = 20
    for i in range(N):
        r = 9 + i
        fx(w, f'B{r}', f'=FLOOR(MIN({X}),$C$6)' if i == 0 else f'=C{r - 1}', 'n1'); fx(w, f'C{r}', f'=B{r}+$C$6', 'n1')
        fx(w, f'D{r}', f'=COUNTIF({X},">="&B{r})-COUNTIF({X},">="&C{r})' if i < N - 1 else f'=COUNTIF({X},">="&B{r})', 'n0'); fx(w, f'E{r}', f'=D{r}/COUNT({X})', 'pc')
    w.write('B29', 'Total', f['b']); fx(w, 'D29', '=SUM(D9:D28)', 'n0'); fx(w, 'E29', '=SUM(E9:E28)', 'pc')
    c = wb.add_chart({'type': 'column'}); c.add_series({'name': 'Districts', 'categories': "=Histogram!$B$9:$B$28", 'values': '=Histogram!$D$9:$D$28', 'gap': 4, 'fill': {'color': '#0369A1'}})
    c.set_title({'name': '=Histogram!$C$5', 'name_font': {'size': 12}}); c.set_legend({'none': True}); c.set_x_axis({'name': 'Lower edge of each bar (%)', 'num_format': '0'}); c.set_y_axis({'name': 'Districts', 'major_gridlines': {'visible': True, 'line': {'color': '#E2DED2'}}})
    c.set_size({'width': 560, 'height': 360}); charts.append((w, 'G5', c))
    say(w, 31, '="The tallest bar holds "&MAX(D9:D28)&" districts, from "&TEXT(INDEX(B9:B28,MATCH(MAX(D9:D28),D9:D28,0)),"0.0")&"% up to "&TEXT(INDEX(C9:C28,MATCH(MAX(D9:D28),D9:D28,0)),"0.0")&"%."', 40)
    care(w, 33, ['Try two or three widths. A shape that appears at only one width is an accident of the width.', 'The last bar takes in everything above its lower edge, so a narrow width can pile districts up there.'])

    # ---- correlation
    w = sheet('Correlation', 'Correlation', 'Do districts that are high on one measure tend to be high, or low, on another?', 'Choose two measures.', [34, 13] + [9.5] * 9, '#0369A1')
    w.write('B5', 'Across (x), %', f['b']); w.merge_range('C5:H5', '', f['inp']); pick(w, 'C5', SCHOOL, SRC); w.set_row(4, 18)
    w.write('B6', 'Up (y), %', f['b']); w.merge_range('C6:H6', '', f['inp']); pick(w, 'C6', STUNT, SRC)
    X, Y = col('$C$5'), col('$C$6')
    a = table(w, 8, [('Districts', f'=COUNT({X})', 'n0', 'Pairs of figures'), ('Correlation, r', f'=CORREL({X},{Y})', 'n3', 'From -1 to 1. At 0 there is no straight-line link'),
        ('r squared', lambda a: f"={a['Correlation, r']}^2", 'n3', 'Share of the variation in one that lines up with the other'),
        ('t statistic', lambda a: f"={a['Correlation, r']}*SQRT(({a['Districts']}-2)/(1-{a['r squared']}))", 'n2', 'r times the root of (n - 2) / (1 - r squared)'),
        ('p-value, two-sided', lambda a: f"=TDIST(ABS({a['t statistic']}),{a['Districts']}-2,2)", 'p4', 'How often chance alone would give an r this far from 0')], wide=11)
    w.write('B16', 'All ten measures against each other', f['h2'])
    # ---- the matrix sits to the right of the reading lines
    say(w, 15, f'="Across "&{a["Districts"]}&" districts r is "&TEXT({a["Correlation, r"]},"0.00")&": "&IF(ABS({a["Correlation, r"]})<0.1,"almost no straight-line link.",IF(ABS({a["Correlation, r"]})<0.3,"a weak",IF(ABS({a["Correlation, r"]})<0.6,"a moderate","a strong"))&IF({a["Correlation, r"]}>0," link in the same direction. Where one is high the other tends to be high."," link in opposite directions. Where one is high the other tends to be low."))', 44)
    for i, n in enumerate(NAMES):
        w.write(17 + i, 1, f'{i + 1}. {n}', f['p']); w.write(16, 2 + i, i + 1, f['thr']); w.set_row(17 + i, 31)
        for j in range(len(NAMES)):
            ci, cj = (f'Data!${chr(68 + z)}${R0}:${chr(68 + z)}${R1}' for z in (i, j))
            fx(w, rc(17 + i, 2 + j), f'=CORREL({ci},{cj})', 'n2')
    w.conditional_format(17, 2, 26, 11, {'type': '3_color_scale', 'min_type': 'num', 'mid_type': 'num', 'max_type': 'num', 'min_value': -1, 'mid_value': 0, 'max_value': 1, 'min_color': '#E9A28B', 'mid_color': '#FFFFFF', 'max_color': '#8FBBD9'})
    w.set_column('N:O', 9, None, {'hidden': 0}); w.write('N4', 'Chart data', f['note']); fx(w, 'N5', '=C5', 'th'); fx(w, 'O5', '=C6', 'th')
    for i in range(len(D)): fx(w, f'N{6 + i}', f'=INDEX({X},{i + 1})', 'n1'); fx(w, f'O{6 + i}', f'=INDEX({Y},{i + 1})', 'n1')
    c = wb.add_chart({'type': 'scatter'}); c.add_series({'name': 'Districts', 'categories': f'=Correlation!$N$6:$N${5 + len(D)}', 'values': f'=Correlation!$O$6:$O${5 + len(D)}', 'marker': {'type': 'circle', 'size': 4, 'fill': {'color': '#0369A1', 'transparency': 55}, 'border': {'none': True}}, 'trendline': {'type': 'linear', 'line': {'color': '#B4512A', 'width': 2}}})
    c.set_legend({'none': True}); c.set_title({'none': True}); c.set_x_axis({'name': '=Correlation!$C$5', 'major_gridlines': {'visible': False}}); c.set_y_axis({'name': '=Correlation!$C$6', 'major_gridlines': {'visible': True, 'line': {'color': '#E2DED2'}}}); c.set_size({'width': 620, 'height': 400}); charts.append((w, 'B36', c))
    w.print_area('A1:L57')
    care(w, 29, ['A correlation does not say that one thing causes the other. Income, caste, distance and state policy move many of these measures together.',
                 'It describes districts. It does not say that a woman with more schooling is less likely to have a stunted child. That needs data on people.',
                 'Look at the chart as well as the number. A curve or a few odd districts can hide behind the same r.'])

    # ---- regression
    w = sheet('Regression', 'Regression', 'When one measure is a point higher, how much higher or lower is another? Does the answer survive when a third is added?', 'Choose the outcome, the measure you care about, and one more to hold constant. The three must differ.', [34, 14, 14, 14, 14, 30], '#0369A1')
    w.set_row(4, 18)
    for r, t, v in ((5, 'Outcome (y), %', STUNT), (6, 'Measure you care about (x1), %', SCHOOL), (7, 'Held constant (x2), %', MARR)):
        w.write(f'B{r}', t, f['b']); w.merge_range(f'C{r}:E{r}', '', f['inp']); pick(w, f'C{r}', v, SRC)
    w.set_column('N:P', 9); w.write('N3', 'Working columns', f['note'])
    for q, s in (('N', '$C$6'), ('O', '$C$7'), ('P', '$C$5')):
        fx(w, f'{q}5', f'={s}', 'th')
        for i in range(len(D)): fx(w, f'{q}{6 + i}', f'=INDEX({col(s)},{i + 1})', 'n1')
    e = 5 + len(D); y, x1, x2 = f'$P$6:$P${e}', f'$N$6:$N${e}', f'$N$6:$O${e}'
    L1 = lambda r, c: f'INDEX(LINEST({y},{x1},TRUE,TRUE),{r},{c})'
    L2 = lambda r, c: f'INDEX(LINEST({y},{x2},TRUE,TRUE),{r},{c})'
    def block(r, title, terms, L, k):
        w.write(f'B{r}', title, f['h2'])
        for i, h in enumerate(['Term', 'Coefficient', 'Standard error', 't', 'p-value', '95% interval']): w.write(r, 1 + i, h, f['thr' if i else 'th'])
        for i, (t, c) in enumerate(terms):
            q = r + 2 + i; fx(w, f'B{q}', t, 'p'); w.set_row(q - 1, 31); fx(w, f'C{q}', '=' + L(1, c), 'n4'); fx(w, f'D{q}', '=' + L(2, c), 'n4'); fx(w, f'E{q}', f'=C{q}/D{q}', 'n2')
            fx(w, f'F{q}', f'=TDIST(ABS(E{q}),{L(4, 2)},2)', 'p4')
            tc = f'TINV(0.05,{L(4, 2)})'; fx(w, f'G{q}', f'=TEXT(C{q}-{tc}*D{q},"0.000")&" to "&TEXT(C{q}+{tc}*D{q},"0.000")', 'rt')
        q = r + 2 + len(terms); w.write(f'B{q}', 'R squared', f['t']); fx(w, f'C{q}', '=' + L(3, 1), 'n3'); w.write(f'D{q}', 'Share of the variation in the outcome that the line accounts for', F(indent=1, align='left'))
        w.write(f'B{q + 1}', 'Degrees of freedom', f['t']); fx(w, f'C{q + 1}', '=' + L(4, 2), 'n0')
        return r + 2
    A = block(9, 'One measure', [('=$C$6', 1), ('="Intercept"', 2)], L1, 1)
    BB = block(16, 'Two measures', [('=$C$6', 2), ('=$C$7', 1), ('="Intercept"', 3)], L2, 2)
    say(w, 24, f'="On its own, a point more on """&$C$6&""" goes with "&TEXT(C{A},"0.00")&" points on the outcome. Between districts with the same figure for """&$C$7&""", it is "&TEXT(C{BB},"0.00")&"."&IF(ABS(C{BB}-C{A})>0.1*ABS(C{A})," Adding the third measure moved the answer by more than a tenth, so part of the first number belonged to it."," Adding the third measure hardly moved the answer.")', 62)
    w.write('B26', 'Predict a district', f['h2']); w.write('B27', 'x1 is', f['t']); w.write('C27', 40, f['inn']); w.write('B28', 'x2 is', f['t']); w.write('C28', 20, f['inn'])
    w.write('B29', 'Outcome the line expects', f['b']); fx(w, 'C29', f'=C{BB + 2}+C{BB}*C27+C{BB + 1}*C28', 'n1')
    w.print_area('A1:G35')
    care(w, 31, ['These are associations between districts. Holding one more measure constant does not turn them into the effect of schooling on stunting.',
                 'The standard errors assume districts are independent. Neighbours in a state share policies and prices, so the true uncertainty is larger. Statistical software can cluster by state.',
                 'Do not predict for values outside the range of the data.'])

    # ---- t-test
    w = sheet('T-test', 'T-test', 'Do two regions differ on average? Did the same districts change between two surveys?', 'Choose a measure and two regions. The second part always compares stunting in 2019-21 and 2023-24.', std, '#0369A1')
    w.write('B5', 'Measure (%)', f['b']); w.merge_range('C5:D5', '', f['inp']); pick(w, 'C5', STUNT, SRC)
    w.write('B6', 'First region', f['b']); pick(w, 'C6', 'East', REG); w.write('B7', 'Second region', f['b']); pick(w, 'C7', 'South', REG); X = col('$C$5')
    grp = lambda c: (f'=COUNTIF({REGS},{c})', f'=AVERAGEIF({REGS},{c},{X})',
                     f'=SQRT((SUMPRODUCT(({REGS}={c})*{X}^2)-COUNTIF({REGS},{c})*AVERAGEIF({REGS},{c},{X})^2)/(COUNTIF({REGS},{c})-1))')
    g1, g2 = grp('$C$6'), grp('$C$7')
    a = table(w, 9, [('Districts, first region', g1[0], 'n0', ''), ('Districts, second region', g2[0], 'n0', ''), ('Mean, first region', g1[1], 'n2', ''), ('Mean, second region', g2[1], 'n2', ''),
        ('Standard deviation, first', g1[2], 'n2', ''), ('Standard deviation, second', g2[2], 'n2', ''),
        ('Difference in means', '=C12-C13', 'n2', 'First minus second'), ('Standard error', '=SQRT(C14^2/C10+C15^2/C11)', 'n3', 'Root of (variance / n) added over the two regions'),
        ('t statistic', '=C16/C17', 'n2', 'Difference divided by its standard error'),
        ('Degrees of freedom', '=(C14^2/C10+C15^2/C11)^2/((C14^2/C10)^2/(C10-1)+(C15^2/C11)^2/(C11-1))', 'n1', "Welch's formula, which lets the two spreads differ"),
        ('p-value, two-sided', '=0', 'p4', 'How often chance alone would give a gap this large'),
        ('Lower end, 95% interval', '=C16-TINV(0.05,ROUND(C19,0))*C17', 'n2', ''), ('Upper end, 95% interval', '=C16+TINV(0.05,ROUND(C19,0))*C17', 'n2', '')])
    fx(w, 'C20', '=TDIST(ABS(C18),ROUND(C19,0),2)', 'p4')
    say(w, 24, '="Districts in the "&C6&" average "&TEXT(C12,"0.0")&"% and in the "&C7&" "&TEXT(C13,"0.0")&"%, a gap of "&TEXT(ABS(C16),"0.0")&" points (95% interval "&TEXT(MIN(ABS(C21),ABS(C22)),"0.0")&" to "&TEXT(MAX(ABS(C21),ABS(C22)),"0.0")&IF(C21*C22<0,", with the direction uncertain","")&")."', 44)
    w.write('B26', 'The same districts, two surveys: stunting', f['h2']); STN = f'Data!${chr(68 + 3)}${R0}:${chr(68 + 3)}${R1}'
    n = f'COUNT({S19})'; ok = f'ISNUMBER({S19})'
    for i, h in enumerate(('Measure', 'Value', 'Formula in words')): w.write(26, 1 + i, h, f[('th', 'thr', 'thi')[i]])
    rows = [('Districts with both figures', f'={n}', 'n0', 'Boundary changes leave some without an earlier figure'), ('Mean 2019-21', f'=AVERAGE({S19})', 'n2', ''),
            ('Mean 2023-24, same districts', f'=SUMPRODUCT({ok}*{STN})/C28', 'n2', ''), ('Mean change', '=C30-C29', 'n2', 'New minus old, district by district'),
            ('Standard deviation of the change', f'=SQRT((SUMPRODUCT({ok}*({STN}-{S19})^2)-C28*C31^2)/(C28-1))', 'n2', ''), ('Standard error', '=C32/SQRT(C28)', 'n3', ''),
            ('t statistic', '=C31/C33', 'n2', ''), ('p-value, two-sided', '=TDIST(ABS(C34),C28-1,2)', 'p4', ''), ('Districts where stunting rose', f'=SUMPRODUCT({ok}*({STN}>{S19}))', 'n0', '')]
    for i, (l, q, m, h) in enumerate(rows): w.write(27 + i, 1, l, f['t']); fx(w, f'C{28 + i}', q, m); w.write(27 + i, 3, h, f['hw'])
    say(w, 38, '="In "&C28&" districts stunting moved by "&TEXT(C31,"+0.0;-0.0")&" points on average between the two surveys. It rose in "&C36&" of them, so the average hides districts going the other way."', 44)
    care(w, 40, ['These are nearly all the districts of India and not a random sample of them. Read the p-value as a check on whether region or year sorts the figures better than chance would.',
                 'A small p-value says a gap is unlikely to be chance. Whether it is large enough to matter is a separate judgement. Report the gap and its interval.',
                 'Use the paired test when the same units are measured twice. Treating them as two separate groups throws the pairing away.'])

    # ---- F-test
    w = sheet('F-test', 'F-test', 'Is one region more uneven inside itself than another?', 'Choose a measure and two regions.', std, '#0369A1')
    w.write('B5', 'Measure (%)', f['b']); w.merge_range('C5:D5', '', f['inp']); pick(w, 'C5', SCHOOL, SRC)
    w.write('B6', 'First region', f['b']); pick(w, 'C6', 'North', REG); w.write('B7', 'Second region', f['b']); pick(w, 'C7', 'East', REG)
    g1, g2 = grp('$C$6'), grp('$C$7')
    a = table(w, 9, [('Districts, first region', g1[0], 'n0', ''), ('Districts, second region', g2[0], 'n0', ''), ('Variance, first region', g1[2] + '^2', 'n2', 'Standard deviation squared'), ('Variance, second region', g2[2] + '^2', 'n2', ''),
        ('F', '=MAX(C12:C13)/MIN(C12:C13)', 'n2', 'Larger variance divided by the smaller'), ('Degrees of freedom, top', '=IF(C12>=C13,C10,C11)-1', 'n0', ''), ('Degrees of freedom, bottom', '=IF(C12>=C13,C11,C10)-1', 'n0', ''),
        ('p-value, two-sided', '=MIN(1,2*FDIST(C14,C15,C16))', 'p4', 'Twice the right-hand tail')])
    say(w, 19, '=IF(C14<1.05,"The two regions are about equally uneven. ","Districts in the "&IF(C12>=C13,C6,C7)&" vary more: the variance is "&TEXT(C14,"0.0")&" times as large. ")&IF(C17<0.05,"A ratio this far from 1 would be unusual by chance.","A ratio like this turns up often by chance.")', 44)
    care(w, 21, ['This test is thrown off by long tails and odd values. Look at a histogram first, and prefer the Levene test in statistical software for data that are not bell-shaped.',
                 'Do not use it to decide which t-test to run. The t-test sheet uses the Welch version, which is safe either way.'])

    # ---- ANOVA
    w = sheet('ANOVA', 'Analysis of variance', 'Do six regions differ, or is the spread inside each region large enough to explain the gaps between them?', 'Choose a measure.', [30, 14, 14, 16, 14, 16], '#0369A1')
    w.write('B5', 'Measure (%)', f['b']); w.merge_range('C5:F5', '', f['inp']); pick(w, 'C5', STUNT, SRC); X = col('$C$5')
    for i, h in enumerate(['Region', 'Districts', 'Mean', 'Standard deviation']): w.write(6, 1 + i, h, f['thr' if i else 'th'])
    for i, g in enumerate(REG):
        r = 8 + i; w.write(f'B{r}', g, f['t'])
        for q, x, m in zip('CDE', grp(f'$B{r}'), ('n0', 'n2', 'n2')): fx(w, f'{q}{r}', x, m)
    w.write('B14', 'All', f['b']); fx(w, 'C14', '=SUM(C8:C13)', 'n0'); fx(w, 'D14', f'=AVERAGE({X})', 'n2'); fx(w, 'E14', f'=STDEV({X})', 'n2')
    for i, h in enumerate(['Source of variation', 'Sum of squares', 'Degrees of freedom', 'Mean square', 'F', 'p-value']): w.write(15, 1 + i, h, f['thr' if i else 'th'])
    w.write('B17', 'Between regions', f['t']); fx(w, 'C17', '=SUMPRODUCT(C8:C13,(D8:D13-D14)^2)', 'n1'); w.write('D17', 5, f['n0']); fx(w, 'E17', '=C17/D17', 'n2'); fx(w, 'F17', '=E17/E18', 'n2'); fx(w, 'G17', '=FDIST(F17,D17,D18)', 'p4')
    w.write('B18', 'Inside regions', f['t']); fx(w, 'C18', '=SUMPRODUCT(C8:C13-1,E8:E13^2)', 'n1'); fx(w, 'D18', '=C14-6', 'n0'); fx(w, 'E18', '=C18/D18', 'n2')
    w.write('B19', 'Total', f['b']); fx(w, 'C19', '=C17+C18', 'n1'); fx(w, 'D19', '=D17+D18', 'n0')
    w.write('B20', 'Share between regions', f['b']); fx(w, 'C20', '=C17/C19', 'pc'); w.write('D20', 'Eta squared: between divided by total', F(indent=1, align='left'))
    c = wb.add_chart({'type': 'bar'}); c.add_series({'name': 'Mean', 'categories': '=ANOVA!$B$8:$B$13', 'values': '=ANOVA!$D$8:$D$13', 'fill': {'color': '#0369A1'}, 'gap': 60, 'data_labels': {'value': True, 'num_format': '0.0'}})
    c.set_legend({'none': True}); c.set_title({'name': 'Average district in each region (%)', 'name_font': {'size': 12}}); c.set_y_axis({'reverse': True}); c.set_x_axis({'visible': False, 'min': 0, 'major_gridlines': {'visible': False}}); c.set_size({'width': 460, 'height': 300}); charts.append((w, 'I5', c))
    say(w, 22, '="Region accounts for "&TEXT(C20,"0%")&" of the variation between districts. The highest average is in the "&INDEX(B8:B13,MATCH(MAX(D8:D13),D8:D13,0))&" ("&TEXT(MAX(D8:D13),"0.0")&"%) and the lowest in the "&INDEX(B8:B13,MATCH(MIN(D8:D13),D8:D13,0))&" ("&TEXT(MIN(D8:D13),"0.0")&"%)."', 44)
    care(w, 24, ['The test says that at least one region differs. It does not say which. Compare pairs afterwards, with a correction for making fifteen comparisons.', 'It assumes the regions have similar spread. Compare the standard deviations above: trouble starts when the largest is more than about twice the smallest.'])

    # ---- smoothing
    C = [k for k in G[0] if k != 'year']
    w = sheet('Smoothing', 'Moving average and exponential smoothing', 'What is the trend under a series that jumps about, and which simple method would have guessed the next year better?', 'Choose a country and how fast the smoothed line should react. Near 0 it is slow and near 1 it follows last year.', [24, 14, 18, 18, 14, 14], '#0F766E')
    w.write('B5', 'Country', f['b']); w.merge_range('C5:D5', '', f['inp']); pick(w, 'C5', 'Sri Lanka', C); w.write('B6', 'Weight', f['b']); w.write('C6', .3, f['inn']); w.data_validation('C6', {'validate': 'decimal', 'criteria': 'between', 'minimum': .05, 'maximum': 1})
    top = 11                                            # first year's row
    for i, h in enumerate(['Year', 'GDP growth (%)', 'Mean of the three years before', 'Smoothed, using years before', 'Miss, moving average', 'Miss, smoothed']): w.write(top - 2, 1 + i, h, f['thr'])
    w.set_row(top - 2, 46); w.set_column('H:H', 3); w.set_column('U:AF', 11)
    w.write('U3', 'Growth, annual % (World Bank)', f['b']); w.write('AD3', 'What the chart draws', f['b']); w.write('U5', 'Year', f['th'])
    for j, k in enumerate(C): w.write(4, 21 + j, k, f['thr'])
    for j, k in enumerate(('Growth', 'Three years', 'Smoothed')): w.write(4, 29 + j, k, f['thr'])
    n = len(G); z = top - 1 + n
    for i, g in enumerate(G):
        r = top + i; w.write(5 + i, 20, int(g['year']), f['yr'])
        for j, k in enumerate(C):
            if g[k] != '': w.write_number(5 + i, 21 + j, float(g[k]), f['n2'])
        w.write(f'B{r}', int(g['year']), f['yr'])
        pickc = f'INDEX($V${6 + i}:$AC${6 + i},MATCH($C$5,$V$5:$AC$5,0))'
        fx(w, f'C{r}', f'=IF({pickc}="","",{pickc})', 'n2')
        fx(w, f'D{r}', f'=IF(COUNT(C{r - 3}:C{r - 1})=3,AVERAGE(C{r - 3}:C{r - 1}),"")' if i > 2 else '=""', 'n2')
        fx(w, f'E{r}', '=""' if i == 0 else f'=IF(C{r - 1}="","",IF(E{r - 1}="",C{r - 1},$C$6*C{r - 1}+(1-$C$6)*E{r - 1}))', 'n2')
        for q, s in (('F', 'D'), ('G', 'E')): fx(w, f'{q}{r}', f'=IF(OR(C{r}="",D{r}=""),"",C{r}-{s}{r})', 'n2')
        for q, s in (('AD', 'C'), ('AE', 'D'), ('AF', 'E')): fx(w, f'{q}{6 + i}', f'=IF({s}{r}="",NA(),{s}{r})', 'n2')
    r = z + 1; w.write(f'B{r}', 'Typical miss, in points', f['b']); fx(w, f'F{r}', f'=SQRT(SUMSQ(F{top}:F{z})/COUNT(F{top}:F{z}))', 'n2'); fx(w, f'G{r}', f'=SQRT(SUMSQ(G{top}:G{z})/COUNT(G{top}:G{z}))', 'n2')
    say(w, 8, f'="For "&C5&" the "&IF(F{r}<G{r},"three-year average","smoothed line")&" came closer, missing the next year by "&TEXT(MIN(F{r}:G{r}),"0.00")&" points in a typical year against "&TEXT(MAX(F{r}:G{r}),"0.00")&". Both miss sudden breaks."', 44)
    c = wb.add_chart({'type': 'line'})
    for q, nm, cl, wd in (('AD', 'GDP growth', '#8C8A82', 1.5), ('AE', 'Three years before', '#0369A1', 2.25), ('AF', 'Smoothed', '#B4512A', 2.25)):
        c.add_series({'name': nm, 'categories': f'=Smoothing!$U$6:$U${5 + n}', 'values': f'=Smoothing!${q}$6:${q}${5 + n}', 'line': {'color': cl, 'width': wd}})
    c.show_na_as_empty_cell(); c.show_blanks_as('span')
    c.set_title({'name': '=Smoothing!$C$5', 'name_font': {'size': 12}}); c.set_legend({'position': 'bottom'}); c.set_x_axis({'interval_unit': 5, 'label_position': 'low'}); c.set_y_axis({'name': 'Growth, annual %', 'major_gridlines': {'visible': True, 'line': {'color': '#E2DED2'}}}); c.set_size({'width': 680, 'height': 420}); charts.append((w, 'I10', c))
    w.print_area(f'A1:S{z + 8}')
    care(w, z + 4, ['Both methods look only at the past of one series. They suit steady things such as monthly clinic visits. They are poor at crises, policy changes and seasons.', 'The World Bank has no growth figure for Afghanistan before 2001 or for 2025, so its columns start later.', 'Choose the weight on early years and test it on later ones. Picking the weight that fits all the years flatters the method.'])

    # ---- index
    w = sheet('Index', 'Composite index', 'How do life expectancy, schooling and income become one human development score?', 'Change the three weights and see which countries move. With equal weights the answer is the published HDI.', [14, 12, 12, 12, 12, 11] + [11] * 7, '#0F766E')
    w.write('B5', 'Weights', f['b'])
    for q, t in zip('CDE', ('Health', 'Education', 'Income')): w.write(f'{q}5', t, f['th']); w.write(f'{q}6', 1, f['inn'])
    w.write('B6', 'Your weights', f['t']); w.write('B7', 'As shares', f['t'])
    for q in 'CDE': fx(w, f'{q}7', f'={q}6/SUM($C$6:$E$6)', 'pc')
    w.write('B9', 'Limits', f['th'])
    for q, t in zip('CDEF', ('Life expectancy, years', 'Expected schooling, years', 'Mean schooling, years', 'Income a head, 2021 PPP $')): w.write(f'{q}9', t, f['th'])
    w.set_row(8, 46); w.write('B10', 'Lowest', f['t']); w.write('B11', 'Highest', f['t']); w.write_row('C10', [20, 0, 0, 100], f['n0']); w.write_row('C11', [85, 18, 15, 75000], f['n0'])
    for i, h in enumerate(['Country, 2025', 'Life expectancy', 'Expected schooling', 'Mean schooling', 'Income a head', 'Health index', 'Education index', 'Income index', 'Your score', 'Your rank', 'Published HDI', 'Published less yours']): w.write(12, 1 + i, h, f['thr' if i else 'th'])
    w.set_row(12, 46); e = 13 + len(H)
    for i, h in enumerate(H):
        r = 14 + i; w.write(f'B{r}', h['country'], f['t'])
        for q, k, m in zip('CDEF', ('life_expectancy', 'expected_schooling', 'mean_schooling', 'gni_per_capita_2021ppp'), ('n1', 'n1', 'n1', 'n0')): w.write_number(f'{q}{r}', float(h[k]), f[m])
        fx(w, f'G{r}', f'=(MIN(C{r},$C$11)-$C$10)/($C$11-$C$10)', 'n3'); fx(w, f'H{r}', f'=(MIN(D{r},$D$11)/$D$11+MIN(E{r},$E$11)/$E$11)/2', 'n3')
        fx(w, f'I{r}', f'=(LN(MIN(F{r},$F$11))-LN($F$10))/(LN($F$11)-LN($F$10))', 'n3'); fx(w, f'J{r}', f'=G{r}^$C$7*H{r}^$D$7*I{r}^$E$7', 'n3'); fx(w, f'K{r}', f'=RANK(J{r},$J$14:$J${e})', 'n0')
        w.write_number(f'L{r}', float(h['published_hdi']), f['n3']); fx(w, f'M{r}', f'=L{r}-ROUND(J{r},3)', 'n3')
    c = wb.add_chart({'type': 'bar'}); c.add_series({'name': 'Your score', 'categories': f'=Index!$B$14:$B${e}', 'values': f'=Index!$J$14:$J${e}', 'fill': {'color': '#0F766E'}, 'gap': 50, 'data_labels': {'value': True, 'num_format': '0.000'}})
    c.set_legend({'none': True}); c.set_title({'name': 'Score with your weights', 'name_font': {'size': 12}}); c.set_y_axis({'reverse': True}); c.set_x_axis({'visible': False, 'min': 0, 'max': 1, 'major_gridlines': {'visible': False}}); c.set_size({'width': 560, 'height': 310}); charts.append((w, 'B32', c))
    say(w, 23, f'="With these weights "&INDEX(B14:B{e},MATCH(1,K14:K{e},0))&" scores highest, at "&TEXT(MAX(J14:J{e}),"0.000")&", and "&INDEX(B14:B{e},MATCH(MIN(J14:J{e}),J14:J{e},0))&" lowest, at "&TEXT(MIN(J14:J{e}),"0.000")&"."', 34)
    care(w, 25, ['Each measure is first put on a scale from 0 to 1 between its limits. Income goes in as a logarithm, because an extra $100 matters more to a poor country.',
                 'The three parts are multiplied, so a country cannot make up for very poor health with high income as easily as it could if they were added.',
                 'Weights are a judgement. Publish them, and show whether the order changes when they do. An index also hides everything it leaves out, inequality among them.'])

    # ---- attributable risk
    w = sheet('Attributable risk', 'Attributable risk', 'How much severe rotavirus illness is due to not being vaccinated, and how many children must be vaccinated to prevent one case?', 'The figures are from the Indian trial of the 116E vaccine, now called Rotavac, in 2011-12. Replace the yellow cells with your own study.', std, '#0F766E')
    for i, h in enumerate(['Severe rotavirus illness, first year', 'Cases', 'Child-years followed']): w.write(4, 1 + i, h, f['th'])
    w.write('B6', 'Given placebo (unprotected)', f['t']); w.write('C6', 76, f['inn']); w.write('D6', 2360, f['inn']); w.write('B7', 'Given vaccine', f['t']); w.write('C7', 71, f['inn']); w.write('D7', 4752, f['inn'])
    w.write('B8', 'Share of children not fully vaccinated', f['t']); w.write('C8', .146, F(bg_color='#FFF3C4', border=1, border_color='#C9A227', font_color='#0B4F7A', bold=True, num_format='0.0%')); w.write('D8', '85.4% had three doses in NFHS-6, 2023-24', f['hw'])
    a = table(w, 10, [('Rate, unprotected', '=C6/D6*100', 'n2', 'Cases for every 100 child-years'), ('Rate, vaccinated', '=C7/D7*100', 'n2', 'Cases for every 100 child-years'), ('Attributable risk', '=C11-C12', 'n2', 'Unprotected minus vaccinated: the extra cases for every 100 child-years'),
        ('Rate ratio', '=C11/C12', 'n2', 'Unprotected divided by vaccinated'), ('Share due to not being vaccinated', '=C13/C11', 'pc', 'Attributable risk divided by the unprotected rate. In a trial this is vaccine efficacy'),
        ('Standard error, log of the ratio', '=SQRT(1/C6+1/C7)', 'n3', 'Root of 1/cases added over the two groups'), ('Lower end, 95% interval', '=1-EXP(-LN(C14)+1.96*C16)', 'pc', 'For the share above'), ('Upper end, 95% interval', '=1-EXP(-LN(C14)-1.96*C16)', 'pc', ''),
        ('Child-years to prevent one case', '=100/C13', 'n0', '100 divided by the attributable risk'), ('Share of all cases due to missed vaccination', '=C8*(C14-1)/(1+C8*(C14-1))', 'pc', 'p(RR - 1) / (1 + p(RR - 1)), where p is the share not vaccinated')])
    for r in (15, 20): w.set_row(r - 1, 31)
    say(w, 22, '="Vaccination prevented "&TEXT(C15,"0%")&" of severe rotavirus illness in the trial (95% interval "&TEXT(C17,"0%")&" to "&TEXT(C18,"0%")&"), or one case for about every "&TEXT(C19,"0")&" child-years. With "&TEXT(C8,"0.0%")&" of children not fully vaccinated, about "&TEXT(C20,"0%")&" of cases today would be due to that, if the trial result holds everywhere."', 62)
    care(w, 24, ['The paper reports 53.6% (35.0 to 66.9) with exact limits, and one case prevented for every 55 infants vaccinated. The interval here uses the usual approximation, so its ends differ slightly.',
                 'These formulas give a cause only when the comparison is fair. A trial makes it fair. In a survey, children who miss vaccines differ in other ways, and the same arithmetic would credit the vaccine with those differences.',
                 'Always give the attributable risk as well as the ratio. Halving a rare illness and halving a common one have the same ratio.'])

    # ---- plan
    w = sheet('Analysis plan', 'Analysis plan', 'What will you calculate, for whom, and what would each answer lead you to do? Fill this in before the data arrive.', 'The first row is an example you can type over.', [30, 24, 22, 18, 20, 22, 24, 22], '#7C3AED')
    for r, t in ((5, 'Study'), (6, 'Who will use the results, and for which decision'), (7, 'Data source, dates and place'), (8, 'Who is in, who is left out'), (9, 'Sample size, and how it was drawn'), (10, 'Weights and clustering'), (11, 'Written by, and date')):
        w.write(f'B{r}', t, f['b']); w.merge_range(f'C{r}:F{r}', '', f['cell']); w.set_row(r - 1, 32); w.write(f'B{r}', t, F(bold=True, text_wrap=True))
    for i, h in enumerate(['Question', 'Outcome, and how it is measured', 'Compared across', 'Kind of outcome', 'Method', 'Table or chart to make', 'What would change your mind', 'Limits you know already']): w.write(12, 1 + i, h, f['th'])
    ex = ['Did stunting fall between the two surveys in the districts we work in?', 'Share of children under 5 who are stunted, height for age, NFHS', '2019-21 and 2023-24, same districts', 'Percentage', 'Paired t-test', 'Table of mean change with its interval, and a chart of every district', 'A fall no larger than in similar districts we do not work in', 'District estimates have wide margins. Boundaries changed in some.']
    for i, x in enumerate(ex): w.write(13, 1 + i, x, f['cell'])
    w.set_row(13, 78)
    for r in range(14, 22): w.set_row(r, 44); [w.write_blank(r, 1 + i, None, f['cell']) for i in range(8)]
    w.data_validation('E14:E22', {'validate': 'list', 'source': ['Percentage', 'Average', 'Yes or no', 'Count', 'Rank or scale', 'Words'], 'error_type': 'information'})
    w.data_validation('F14:F22', {'validate': 'list', 'source': ['Describe only', 'Correlation', 'Regression', 'T-test, two groups', 'Paired t-test', 'ANOVA', 'Chi-squared', 'Logistic regression', 'Coding of themes'], 'error_type': 'information'})
    w.write('B24', 'Decide now', f['h2']); w.write('C24', 'Your decision', f['h2'])
    for i, x in enumerate(['Which one outcome matters most?', 'What will you do about missing answers?', 'How will you spot and treat impossible or extreme values?', 'Which subgroups will you report, and are they large enough?', 'How will you allow for testing many outcomes?', 'What size of difference would matter in practice?', 'What will you publish if the result is not the one you hoped for?', 'How will answers be kept private, and when will the data be deleted?']):
        w.write(24 + i, 1, x, f['p']); w.merge_range(24 + i, 2, 24 + i, 5, '', f['cell']); w.set_row(24 + i, 34)
    for w, at, c in charts: w.insert_chart(at, c)      # last, so that row heights are settled
    wb.close()


def solve(path, tmp):
    # LibreOffice keeps a stored answer rather than work it out, so the copy it gets has none.
    bare = Path(tmp) / 'bare' / path.name; bare.parent.mkdir(exist_ok=True); openpyxl.load_workbook(path).save(bare)
    subprocess.run(['soffice', '--headless', f'-env:UserInstallation=file://{tmp}/lo', '--convert-to', 'xlsx:Calc MS Excel 2007 XML', '--outdir', f'{tmp}/out', str(bare)], check=True, capture_output=True, timeout=170)
    wb = openpyxl.load_workbook(f'{tmp}/out/{path.name}', data_only=True)
    return {(s.title, c.coordinate): c.value for s in wb for row in s.iter_rows() for c in row if c.value is not None}


def verify(v):
    import numpy as np, scipy.stats as st, statsmodels.api as sm
    A = {k: np.array([float(d[k]) for d in D]) for k, _ in COLS}; reg = np.array([d['region'] for d in D]); s = A['stunted']; bad = []
    def eq(name, sheet, cell, want, tol=1e-6):
        got = v.get((sheet, cell)); ok = isinstance(got, (int, float)) and abs(got - want) <= (tol * max(1, abs(want)) if abs(want) > 1e-3 or want == 0 else 1e-3 * abs(want)); print(f'{"ok  " if ok else "FAIL"} {name:44s} {got} {want:.6g}'); ok or bad.append(name)
    for i, x in enumerate([len(s), s.mean(), np.median(s), s.std(ddof=1), s.var(ddof=1), s.min(), np.percentile(s, 25), np.percentile(s, 75), s.max()]): eq('describe %d' % i, 'Describe', f'C{8 + i}', x)
    eq('skewness', 'Describe', 'C18', st.skew(s, bias=False)); eq('histogram total', 'Histogram', 'D29', len(s))
    r = st.pearsonr(A['schooling10_women'], s); eq('r', 'Correlation', 'C10', r.statistic); eq('r p', 'Correlation', 'C13', r.pvalue, 1e-9)
    m1 = sm.OLS(s, sm.add_constant(A['schooling10_women'])).fit(); m2 = sm.OLS(s, sm.add_constant(np.c_[A['schooling10_women'], A['child_marriage']])).fit()
    for n, c, x in (('b one', 'C11', m1.params[1]), ('se one', 'D11', m1.bse[1]), ('a one', 'C12', m1.params[0]), ('R2 one', 'C13', m1.rsquared), ('b1 two', 'C18', m2.params[1]), ('b2 two', 'C19', m2.params[2]), ('a two', 'C20', m2.params[0]), ('se b1 two', 'D18', m2.bse[1]), ('p b1 two', 'F18', m2.pvalues[1]), ('R2 two', 'C21', m2.rsquared), ('df two', 'C22', m2.df_resid)): eq('regression ' + n, 'Regression', c, x)
    e, o = s[reg == 'East'], s[reg == 'South']; t = st.ttest_ind(e, o, equal_var=False); eq('welch t', 'T-test', 'C18', t.statistic); eq('welch df', 'T-test', 'C19', t.df); eq('welch p', 'T-test', 'C20', t.pvalue, 1e-9)
    ci = t.confidence_interval(); eq('welch low', 'T-test', 'C21', ci.low, 2e-3); eq('welch high', 'T-test', 'C22', ci.high, 2e-3)
    ok = [d for d in D if d['stunted_2019']]; a, b = (np.array([float(d[k]) for d in ok]) for k in ('stunted', 'stunted_2019')); t = st.ttest_rel(a, b)
    eq('paired mean', 'T-test', 'C31', (a - b).mean()); eq('paired t', 'T-test', 'C34', t.statistic); eq('paired p', 'T-test', 'C35', t.pvalue); eq('rose', 'T-test', 'C36', (a > b).sum())
    n, q = A['schooling10_women'][reg == 'North'], A['schooling10_women'][reg == 'East']; V = [n.var(ddof=1), q.var(ddof=1)]; F = max(V) / min(V); df = (len(n) - 1, len(q) - 1) if V[0] >= V[1] else (len(q) - 1, len(n) - 1)
    eq('F', 'F-test', 'C14', F); eq('F p', 'F-test', 'C17', min(1, 2 * st.f.sf(F, *df)))
    f = st.f_oneway(*[s[reg == g] for g in REG]); eq('anova F', 'ANOVA', 'F17', f.statistic); eq('anova p', 'ANOVA', 'G17', f.pvalue, 1e-9)
    y = [float(g['Sri Lanka']) for g in G]; ex = [y[0]]
    for i in range(1, len(y) - 1): ex.append(.3 * y[i] + .7 * ex[-1])
    fc = [None] + ex; eq('smoothed last', 'Smoothing', f'E{10 + len(y)}', fc[-1]); eq('moving last', 'Smoothing', f'D{10 + len(y)}', sum(y[-4:-1]) / 3)
    eq('miss smoothed', 'Smoothing', f'G{11 + len(y)}', (sum((y[i] - fc[i]) ** 2 for i in range(3, len(y))) / (len(y) - 3)) ** .5)
    for i, h in enumerate(H): eq('HDI ' + h['country'], 'Index', f'M{14 + i}', 0, 1e-9)
    eq('efficacy', 'Attributable risk', 'C15', 1 - (71 / 4752) / (76 / 2360))
    err = [k for k, x in v.items() if isinstance(x, str) and (x.startswith('#') or 'Err:' in x) and not (k[0] == 'Smoothing' and k[1].startswith(('AD', 'AE', 'AF')))]; print('cells in error:', err[:8]); sys.exit(1 if bad or err else 0)


if __name__ == '__main__':
    with tempfile.TemporaryDirectory() as tmp:
        first = Path(tmp) / 'data-analysis-workbook.xlsx'
        if '--verify' in sys.argv: verify(solve(OUT, tmp))
        write(first, {}); known = solve(first, tmp); write(OUT, known); print('wrote', OUT.relative_to(ROOT), OUT.stat().st_size // 1024, 'KB')
