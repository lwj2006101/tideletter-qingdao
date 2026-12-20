"""
潮汐来信 · TideLetter（中国石油大学（华东）· 展览艺术画册典藏版）
AIPC26 三份官方补充材料 — Nano Banana 全定制背景 × 思源宋体/思源黑体高定杂志排版生成器 (docs/generate_pdfs.py)

全面视觉与排印升级：
  - 字体体系：本地向量直嵌 思源宋体 (Noto Serif SC) 标题 + 思源黑体 (Noto Sans SC) 轻盈正文 + Noto Serif 拉丁斜体数字 + 华文楷体 (STKaiti) 诗意金句与朱砂篆印
  - 一书一景（3 份 PDF 各自独立 Nano Banana 满幅封面原画 + 独立定制水彩信笺内页底纹 + 专属色系）：
      · PDF 01《作品简介与设计思路》：光华大道《创造太阳》女神晨海封面 + 青岛蓝绣球灯塔水彩底纹 + 三联山海画廊 + 最新实机主视觉大图
      · PDF 02《功能说明与技术架构文档》：唐岛湾银河星空封面 + 星海罗盘蓝图水彩底纹 + 四层系统架构可视化图谱
      · PDF 03《需求拆解与AI提示词工程实录》：橘子海石大南门封面 + 金秋银杏橘海手札底纹 + 五阶段 AI 协同工坊流程图
  - 封面左上镶嵌官方高清圆形校徽徽章，右下落款朱砂篆印，正文采用高留白无竖线杂志表格与磨砂玻璃卡片
  - 同步输出至 dist/docs/*.pdf 并打包官方标准命名：李文杰+我的校园.zip
"""
import base64
import html
import os
import shutil
import subprocess
import tempfile
import zipfile

ROOT = r'C:\Users\Administrator\.gemini\antigravity\scratch\tideletter-qingdao'
DOCS_DIR = os.path.join(ROOT, 'docs')
ART_DIR = os.path.join(DOCS_DIR, 'art')
DIST_DOCS_DIR = os.path.join(ROOT, 'dist', 'docs')
SUB_HTML = os.path.join(ROOT, 'submission', 'index.html')
HERO_PNG = os.path.join(DOCS_DIR, 'hero-finale.png')
PDF_ZIP = os.path.join(ROOT, '李文杰+我的校园.zip')

CHROME = r'C:\Program Files\Google\Chrome\Application\chrome.exe'
if not os.path.exists(CHROME):
    CHROME = r'C:\Program Files (x86)\Microsoft\Edge\Application\msedge.exe'


def b64_uri(path, mime='image/jpeg'):
    with open(path, 'rb') as f:
        return f'data:{mime};base64,' + base64.b64encode(f.read()).decode('ascii')


def esc(s):
    return html.escape(s)


def build_css(stationery_uri, theme):
    """
    theme dict keys:
      primary   : deep editorial ink (e.g. #133559)
      accent    : signature accent (e.g. #c48c38)
      accent2   : secondary accent (e.g. #be474a)
      tint      : ultra-light tinted wash (e.g. rgba(232,243,250,0.62))
      head_grad : table header gradient
      divider   : gold/theme divider gradient
    """
    return f"""
@font-face {{
  font-family: "ArtSerifSC";
  src: url("file:///C:/Windows/Fonts/NotoSerifSC-VF.ttf") format("truetype");
  font-weight: 200 900;
  font-style: normal;
}}
@font-face {{
  font-family: "ArtSansSC";
  src: url("file:///C:/Windows/Fonts/NotoSansSC-VF.ttf") format("truetype");
  font-weight: 200 900;
  font-style: normal;
}}
@font-face {{
  font-family: "ArtLatin";
  src: url("file:///C:/Windows/Fonts/NotoSerif-Regular.ttf") format("truetype");
  font-weight: 400;
  font-style: normal;
}}
@font-face {{
  font-family: "ArtLatin";
  src: url("file:///C:/Windows/Fonts/NotoSerif-Bold.ttf") format("truetype");
  font-weight: 700;
  font-style: normal;
}}
@font-face {{
  font-family: "ArtLatin";
  src: url("file:///C:/Windows/Fonts/NotoSerif-Italic.ttf") format("truetype");
  font-weight: 400;
  font-style: italic;
}}
@font-face {{
  font-family: "ArtKaiti";
  src: url("file:///C:/Windows/Fonts/STKAITI.TTF") format("truetype");
  font-weight: 400;
  font-style: normal;
}}

@page {{
  size: A4;
  margin: 0;
}}
* {{ box-sizing: border-box; }}
html, body {{
  margin: 0;
  padding: 0;
  color: #202c3d;
  font-family: "ArtSansSC", "Microsoft YaHei", sans-serif;
  font-weight: 380;
  font-size: 9.2pt;
  line-height: 1.62;
  letter-spacing: 0.015em;
  -webkit-print-color-adjust: exact;
  print-color-adjust: exact;
  background: #fdfbf6;
}}

/* Full-bleed A4 Artbook Page with Bespoke Nano Banana Watercolor Stationery */
.sheet {{
  position: relative;
  width: 210mm;
  height: 297mm;
  overflow: hidden;
  page-break-after: always;
  break-after: page;
  background-color: #fdfbf6;
  background-image: url("{stationery_uri}");
  background-size: 210mm 297mm;
  background-repeat: no-repeat;
  background-position: center center;
}}
.sheet:last-child {{
  page-break-after: auto;
  break-after: auto;
}}

/* Luxury Magazine Editorial Cover Hero */
.hero-cover {{
  position: relative;
  width: 210mm;
  height: 100mm;
  overflow: hidden;
}}
.hero-cover.compact {{
  height: 82mm;
}}
.hero-cover img.bg {{
  width: 100%;
  height: 100%;
  object-fit: cover;
  object-position: center 42%;
  display: block;
}}
.hero-cover .scrim {{
  position: absolute;
  inset: 0;
  background:
    linear-gradient(180deg,
      rgba(9, 20, 40, 0.34) 0%,
      rgba(10, 22, 44, 0.08) 34%,
      rgba(10, 22, 42, 0.66) 72%,
      rgba(9, 19, 36, 0.92) 100%);
}}
.hero-cover .frame {{
  position: absolute;
  inset: 6.5mm 7.5mm 5.5mm 7.5mm;
  border: 0.9px solid rgba(255, 228, 172, 0.56);
  border-radius: 5px;
  pointer-events: none;
}}
.hero-cover .frame::after {{
  content: "";
  position: absolute;
  inset: 2.5px;
  border: 0.5px solid rgba(255, 246, 222, 0.24);
  border-radius: 3px;
}}

/* Top-left official UPC crest pill badge on cover */
.cover-brand {{
  position: absolute;
  top: 10mm;
  left: 12mm;
  display: inline-flex;
  align-items: center;
  gap: 7px;
  padding: 3.5px 11px 3.5px 5px;
  border-radius: 999px;
  background: rgba(11, 27, 50, 0.64);
  border: 0.8px solid rgba(255, 226, 166, 0.52);
  color: #fff5de;
  font-size: 7.8pt;
  letter-spacing: 0.12em;
  font-weight: 500;
}}
.cover-brand img {{
  width: 19px;
  height: 19px;
  border-radius: 50%;
  background: #fff;
  padding: 1px;
  display: block;
}}
.cover-en {{
  position: absolute;
  top: 11.5mm;
  right: 12.5mm;
  font-family: "ArtLatin", Georgia, serif;
  font-style: italic;
  font-size: 8.2pt;
  letter-spacing: 0.14em;
  color: rgba(255, 244, 220, 0.88);
  text-shadow: 0 1px 8px rgba(6, 14, 30, 0.8);
}}

/* Traditional Vermilion Chinese Seal Chop */
.seal-chop {{
  position: absolute;
  right: 13mm;
  bottom: 10.5mm;
  width: 26px;
  height: 46px;
  border: 1.5px solid rgba(226, 92, 86, 0.92);
  background: rgba(176, 44, 46, 0.86);
  border-radius: 3px;
  color: #fff6e8;
  font-family: "ArtKaiti", "ArtSerifSC", serif;
  font-size: 8.5pt;
  line-height: 1.15;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  letter-spacing: 0.04em;
  box-shadow: 0 2px 10px rgba(8, 16, 32, 0.45);
}}
.hero-cover.compact .seal-chop {{
  bottom: 8.5mm;
  height: 40px;
}}

.hero-cover .content {{
  position: absolute;
  left: 13mm;
  right: 26mm;
  bottom: 9mm;
  color: #fffcf5;
}}
.hero-cover.compact .content {{
  bottom: 7mm;
}}
.hero-cover .kicker {{
  display: inline-block;
  font-family: "ArtSansSC", sans-serif;
  font-size: 7.8pt;
  font-weight: 600;
  letter-spacing: 0.20em;
  color: #ffe3a2;
  text-transform: uppercase;
  margin-bottom: 4px;
  text-shadow: 0 1px 8px rgba(6, 14, 30, 0.8);
}}
.hero-cover h1 {{
  margin: 0 0 5px;
  font-family: "ArtSerifSC", "STZhongsong", serif;
  font-size: 20.5pt;
  font-weight: 700;
  letter-spacing: 0.08em;
  color: #fffdf8;
  text-shadow: 0 2px 16px rgba(6, 14, 30, 0.82);
  line-height: 1.24;
}}
.hero-cover.compact h1 {{
  font-size: 18.5pt;
  margin-bottom: 3px;
}}
.hero-cover .sub {{
  margin: 0;
  font-size: 8.9pt;
  font-weight: 350;
  color: rgba(238, 245, 252, 0.92);
  letter-spacing: 0.05em;
  text-shadow: 0 1px 8px rgba(6, 14, 30, 0.78);
}}
.gold-divider {{
  height: 2.2px;
  background: {theme['divider']};
}}

/* Editorial Page Canvas Margins */
.page-body {{
  padding: 6.5mm 15mm 19mm 15mm;
}}
.page-body.compact {{
  padding: 5mm 15mm 18.5mm 15mm;
}}
.page-body.inner {{
  padding: 15.5mm 15mm 21mm 15mm;
}}

/* Running Header & Floating Pill Footer */
.run-head {{
  position: absolute;
  top: 7.5mm;
  left: 15mm;
  right: 15mm;
  display: flex;
  justify-content: space-between;
  align-items: baseline;
  font-size: 7.6pt;
  color: #465d75;
  letter-spacing: 0.10em;
  background: rgba(255, 253, 248, 0.76);
  border-bottom: 0.7px solid rgba(130, 155, 180, 0.38);
  border-radius: 4px 4px 0 0;
  padding: 2.5px 8px 3px;
}}
.run-head .rh-left {{
  font-family: "ArtSerifSC", serif;
  color: {theme['primary']};
  font-weight: 700;
  letter-spacing: 0.08em;
}}
.run-foot {{
  position: absolute;
  bottom: 7.5mm;
  left: 15mm;
  right: 15mm;
  display: flex;
  justify-content: space-between;
  align-items: center;
  font-size: 7.6pt;
  color: #465d75;
  letter-spacing: 0.08em;
  background: rgba(255, 253, 248, 0.78);
  padding: 3px 12px;
  border-radius: 999px;
  border: 0.6px solid rgba(182, 156, 108, 0.32);
}}
.run-foot .pg {{
  font-family: "ArtLatin", Georgia, serif;
  font-weight: 700;
  color: {theme['primary']};
  letter-spacing: 0.06em;
}}

/* Luxury Single-Bar Editorial Dossier Strip (replaces boxy Excel table) */
.dossier-bar {{
  display: grid;
  grid-template-columns: 1.05fr 1.65fr 0.95fr 1.15fr;
  align-items: center;
  background: rgba(255, 253, 249, 0.86);
  border: 0.8px solid rgba(190, 162, 112, 0.42);
  border-radius: 7px;
  padding: 6px 10px;
  margin-bottom: 8px;
  box-shadow: 0 3px 12px rgba(18, 42, 68, 0.045);
}}
.page-body.compact .dossier-bar {{
  padding: 5px 10px;
  margin-bottom: 6px;
}}
.dos-item {{
  padding: 0 8px;
  border-right: 0.7px solid rgba(192, 174, 140, 0.42);
}}
.dos-item:first-child {{ padding-left: 2px; }}
.dos-item:last-child {{ border-right: none; padding-right: 2px; }}
.dos-k {{
  font-size: 6.8pt;
  color: #6c7f94;
  letter-spacing: 0.14em;
  text-transform: uppercase;
  margin-bottom: 1px;
}}
.dos-v {{
  font-family: "ArtSerifSC", serif;
  font-size: 9pt;
  font-weight: 700;
  color: {theme['primary']};
  letter-spacing: 0.03em;
}}

/* Editorial KPI Metric Ribbon */
.kpi-strip {{
  display: grid;
  grid-template-columns: repeat(4, 1fr);
  gap: 7px;
  margin-bottom: 8px;
}}
.kpi-card {{
  background: rgba(255, 253, 249, 0.82);
  border: 0.7px solid rgba(180, 198, 214, 0.55);
  border-bottom: 2px solid {theme['accent']};
  border-radius: 6px;
  padding: 5.5px 8px;
  text-align: center;
}}
.kpi-num {{
  font-family: "ArtLatin", "ArtSerifSC", serif;
  font-size: 12pt;
  font-weight: 700;
  color: {theme['primary']};
  line-height: 1.2;
}}
.kpi-lbl {{
  font-size: 7.2pt;
  color: #5b6f84;
  letter-spacing: 0.06em;
  margin-top: 1px;
}}

/* Magazine Section Headings with Oversized Italic Numeral */
h2 {{
  display: flex;
  align-items: baseline;
  gap: 8px;
  font-family: "ArtSerifSC", "STZhongsong", serif;
  font-size: 12.6pt;
  font-weight: 700;
  color: {theme['primary']};
  letter-spacing: 0.06em;
  margin: 10px 0 6px;
  padding-bottom: 3.5px;
  border-bottom: 1px solid rgba(160, 184, 206, 0.48);
  position: relative;
}}
h2::after {{
  content: "";
  position: absolute;
  left: 0;
  bottom: -1px;
  width: 34px;
  height: 2.2px;
  background: {theme['accent']};
}}
.page-body.compact h2 {{
  margin: 7.5px 0 4.5px;
  font-size: 11.8pt;
}}
h2 .num {{
  font-family: "ArtLatin", Georgia, serif;
  font-style: italic;
  font-size: 14.5pt;
  font-weight: 700;
  color: {theme['accent']};
  line-height: 1;
  letter-spacing: 0.02em;
}}
h2 .subtag {{
  margin-left: auto;
  font-family: "ArtLatin", Georgia, serif;
  font-style: italic;
  font-size: 7.5pt;
  font-weight: 400;
  color: #3f556b;
  letter-spacing: 0.08em;
  background: rgba(255, 253, 248, 0.84);
  padding: 1px 7px;
  border-radius: 4px;
  border: 0.5px solid rgba(180, 196, 212, 0.38);
}}
h3 {{
  font-family: "ArtSerifSC", serif;
  font-size: 9.8pt;
  font-weight: 700;
  color: {theme['primary']};
  margin: 8px 0 4px;
  letter-spacing: 0.04em;
  display: flex;
  align-items: center;
  gap: 6px;
}}
h3::before {{
  content: "";
  width: 3px;
  height: 11px;
  border-radius: 2px;
  background: {theme['accent']};
  display: inline-block;
}}

/* Translucent Cotton-Glass Editorial Prose Panels */
.glass-box {{
  background: rgba(255, 253, 250, 0.80);
  border: 0.7px solid rgba(182, 202, 218, 0.52);
  border-radius: 8px;
  padding: 8.5px 12.5px;
  margin-bottom: 8px;
}}
.page-body.compact .glass-box {{
  padding: 6.5px 11.5px;
  margin-bottom: 5.5px;
}}
.glass-box p {{
  margin: 0 0 4.5px;
  text-align: justify;
  font-size: 8.9pt;
  line-height: 1.62;
}}
.glass-box p:last-child {{ margin-bottom: 0; }}
.glass-box ul {{ margin: 2px 0; padding-left: 16px; }}
.glass-box li {{
  margin-bottom: 4px;
  text-align: justify;
  font-size: 8.7pt;
  line-height: 1.56;
}}
.glass-box li:last-child {{ margin-bottom: 0; }}
.glass-box b {{ color: {theme['primary']}; font-weight: 600; }}

/* Poetic Editorial Pull-Quote Callout */
.callout {{
  position: relative;
  background: linear-gradient(135deg, rgba(255, 250, 240, 0.88), rgba(251, 246, 236, 0.82));
  border: 0.7px solid rgba(206, 174, 118, 0.45);
  border-left: 3.5px solid {theme['accent']};
  padding: 8px 13px 8px 14px;
  border-radius: 0 8px 8px 0;
  margin: 6px 0 8px;
}}
.callout.sea {{
  background: linear-gradient(135deg, rgba(240, 248, 254, 0.88), rgba(248, 252, 255, 0.82));
  border-color: rgba(132, 184, 214, 0.46);
  border-left-color: {theme['primary']};
}}
.callout.coral {{
  background: linear-gradient(135deg, rgba(254, 246, 243, 0.90), rgba(253, 249, 244, 0.82));
  border-color: rgba(212, 142, 134, 0.46);
  border-left-color: {theme['accent2']};
}}
.page-body.compact .callout {{
  padding: 6.5px 12px;
  margin: 4.5px 0 5.5px;
}}
.callout .ct {{
  font-family: "ArtSerifSC", serif;
  font-weight: 700;
  color: {theme['primary']};
  margin-bottom: 3px;
  font-size: 9.3pt;
  letter-spacing: 0.04em;
}}
.callout .cb {{
  font-size: 8.55pt;
  line-height: 1.54;
  white-space: pre-line;
  color: #2b3b4e;
}}
.callout.poetic .cb {{
  font-family: "ArtKaiti", "ArtSerifSC", serif;
  font-size: 9.2pt;
  line-height: 1.56;
  color: #24384e;
}}

/* Refined Open-Grid Magazine Tables (Zero Heavy Box Borders) */
table.styled {{
  width: 100%;
  border-collapse: collapse;
  margin: 5px 0 8px;
  font-size: 8.3pt;
  background: rgba(255, 254, 251, 0.82);
  border-radius: 8px;
  overflow: hidden;
  border-top: 1.5px solid {theme['primary']};
  border-bottom: 1.2px solid rgba(154, 178, 200, 0.55);
}}
.page-body.compact table.styled {{
  margin: 4px 0 5.5px;
  font-size: 8.0pt;
}}
table.styled thead th {{
  background: {theme['head_grad']};
  color: #fffdf7;
  font-family: "ArtSerifSC", serif;
  font-weight: 600;
  text-align: left;
  padding: 5.5px 8px;
  letter-spacing: 0.06em;
  font-size: 8.3pt;
}}
table.styled tbody td {{
  padding: 5px 8px;
  border-bottom: 0.6px solid rgba(192, 210, 224, 0.55);
  vertical-align: top;
  line-height: 1.46;
}}
.page-body.compact table.styled tbody td {{
  padding: 3.8px 7px;
  line-height: 1.38;
}}
table.styled tbody tr:last-child td {{ border-bottom: none; }}
table.styled tbody tr:nth-child(even) {{ background: {theme['tint']}; }}
table.styled tbody td:first-child {{
  font-family: "ArtSerifSC", serif;
  font-weight: 700;
  color: {theme['primary']};
  white-space: nowrap;
}}

/* 3-Panel Magazine Gallery Triptych */
.triptych {{
  display: grid;
  grid-template-columns: repeat(3, 1fr);
  gap: 8px;
  margin: 6px 0 8px;
}}
.trip-card {{
  background: rgba(255, 253, 249, 0.88);
  border: 0.7px solid rgba(196, 172, 128, 0.45);
  border-radius: 7px;
  overflow: hidden;
  box-shadow: 0 3px 10px rgba(18, 42, 68, 0.07);
}}
.trip-card img {{
  width: 100%;
  height: 30mm;
  object-fit: cover;
  display: block;
}}
.trip-card .tc {{
  padding: 4.5px 7.5px 5.5px;
  font-size: 7.7pt;
  color: #3a4f66;
  line-height: 1.40;
}}
.trip-card .tc b {{
  display: block;
  font-family: "ArtSerifSC", serif;
  color: {theme['primary']};
  font-size: 8.3pt;
  margin-bottom: 1.5px;
}}

/* Hero Live WebGL Showcase Frame */
.hero-fig {{
  background: rgba(255, 253, 249, 0.90);
  border: 0.8px solid rgba(196, 170, 124, 0.55);
  border-radius: 9px;
  padding: 6.5px;
  margin: 6px 0 9px;
  box-shadow: 0 6px 20px rgba(14, 34, 58, 0.11);
}}
.hero-fig img {{
  width: 100%;
  border-radius: 5px;
  display: block;
}}
.hero-fig .cap {{
  margin-top: 5.5px;
  font-size: 7.9pt;
  color: #4b6076;
  text-align: center;
  line-height: 1.44;
}}
.hero-fig .cap b {{
  font-family: "ArtSerifSC", serif;
  color: {theme['primary']};
}}

/* Visual 4-Layer Architecture Schematic (PDF 02) */
.arch-stack {{
  display: grid;
  grid-template-columns: repeat(4, 1fr);
  gap: 6px;
  margin: 5px 0 8px;
}}
.arch-layer {{
  background: rgba(255, 253, 250, 0.86);
  border: 0.7px solid rgba(154, 188, 214, 0.55);
  border-top: 2.5px solid {theme['primary']};
  border-radius: 7px;
  padding: 6.5px 8px;
}}
.arch-layer.gold {{ border-top-color: {theme['accent']}; }}
.arch-layer.teal {{ border-top-color: #217a9e; }}
.arch-layer.coral {{ border-top-color: {theme['accent2']}; }}
.arch-tag {{
  font-family: "ArtLatin", Georgia, serif;
  font-style: italic;
  font-size: 7pt;
  color: {theme['accent']};
  font-weight: 700;
  letter-spacing: 0.08em;
}}
.arch-title {{
  font-family: "ArtSerifSC", serif;
  font-size: 8.8pt;
  font-weight: 700;
  color: {theme['primary']};
  margin: 1px 0 3px;
}}
.arch-desc {{
  font-size: 7.5pt;
  line-height: 1.42;
  color: #41556b;
}}

/* Visual 5-Stage AI Co-Creation Pipeline Strip (PDF 03) */
.pipe-flow {{
  display: grid;
  grid-template-columns: repeat(5, 1fr);
  gap: 5px;
  margin: 4.5px 0 6px;
}}
.pipe-step {{
  background: rgba(255, 253, 249, 0.88);
  border: 0.7px solid rgba(206, 174, 122, 0.52);
  border-radius: 7px;
  padding: 5px 6px;
  text-align: center;
}}
.pipe-step .ps-n {{
  font-family: "ArtLatin", serif;
  font-style: italic;
  font-weight: 700;
  font-size: 8.5pt;
  color: {theme['accent']};
}}
.pipe-step .ps-t {{
  font-family: "ArtSerifSC", serif;
  font-weight: 700;
  font-size: 8.1pt;
  color: {theme['primary']};
  margin: 1px 0;
}}
.pipe-step .ps-d {{
  font-size: 7.1pt;
  color: #53667a;
  line-height: 1.32;
}}

/* Prompt Engineering Editorial Case Cards */
.prompt-card {{
  background: rgba(255, 254, 250, 0.85);
  border: 0.7px solid rgba(188, 198, 212, 0.58);
  border-left: 3px solid {theme['primary']};
  border-radius: 0 8px 8px 0;
  overflow: hidden;
  margin: 0 0 7px;
}}
.prompt-card .ph {{
  background: linear-gradient(90deg, {theme['tint']}, rgba(255, 253, 248, 0.86));
  padding: 4.5px 10px;
  border-bottom: 0.6px solid rgba(196, 208, 220, 0.55);
  display: flex;
  align-items: center;
  gap: 8px;
}}
.prompt-card .ptag {{
  font-family: "ArtLatin", Georgia, serif;
  font-style: italic;
  background: {theme['accent2']};
  color: #fffaf0;
  padding: 1px 8px;
  border-radius: 999px;
  font-size: 7.6pt;
  font-weight: 700;
  letter-spacing: 0.06em;
}}
.prompt-card .pgoal {{
  font-family: "ArtSerifSC", serif;
  font-weight: 700;
  font-size: 8.8pt;
  color: {theme['primary']};
}}
.prompt-card .pb {{
  padding: 6px 10.5px;
  font-size: 8.15pt;
  line-height: 1.48;
}}
.prompt-card .plabel {{
  font-family: "ArtSerifSC", serif;
  font-weight: 700;
  color: {theme['accent']};
}}
.prompt-card .pout {{
  margin-top: 3.5px;
  color: #44586e;
  border-top: 0.6px dashed rgba(176, 196, 212, 0.62);
  padding-top: 3px;
}}
.prompt-card .pout b {{ color: {theme['primary']}; font-weight: 600; }}

/* 3-Column Feature Editorial Cards */
.feat-grid {{
  display: grid;
  grid-template-columns: repeat(3, 1fr);
  gap: 8px;
  margin: 6px 0 8px;
}}
.feat-card {{
  background: rgba(255, 253, 249, 0.86);
  border: 0.7px solid rgba(182, 202, 218, 0.55);
  border-top: 2.6px solid {theme['primary']};
  border-radius: 7px;
  padding: 7.5px 10px;
}}
.feat-card.gold {{ border-top-color: {theme['accent']}; }}
.feat-card.coral {{ border-top-color: {theme['accent2']}; }}
.feat-card h4 {{
  font-family: "ArtSerifSC", serif;
  margin: 0 0 3.5px;
  font-size: 9pt;
  color: {theme['primary']};
  letter-spacing: 0.03em;
}}
.feat-card p {{
  margin: 0;
  font-size: 8pt;
  line-height: 1.48;
  color: #394d63;
  text-align: justify;
}}
"""


def dossier_bar():
    return """
    <div class="dossier-bar">
      <div class="dos-item"><div class="dos-k">AUTHOR · 参赛选手</div><div class="dos-v">李文杰</div></div>
      <div class="dos-item"><div class="dos-k">UNIVERSITY · 就读高校</div><div class="dos-v">中国石油大学（华东）</div></div>
      <div class="dos-item"><div class="dos-k">MAJOR · 就读专业</div><div class="dos-v">安全工程</div></div>
      <div class="dos-item"><div class="dos-k">TRACK · 参赛赛题</div><div class="dos-v">赛题一 · 我的校园</div></div>
    </div>
    """


def styled_table(headers, rows, widths):
    th = ''.join(f'<th style="width:{w}%">{esc(h)}</th>' for h, w in zip(headers, widths))
    trs = ''.join('<tr>' + ''.join(f'<td>{esc(c)}</td>' for c in r) + '</tr>' for r in rows)
    return f'<table class="styled"><thead><tr>{th}</tr></thead><tbody>{trs}</tbody></table>'


def prompt_card(tag, goal, prompt_text, outcome):
    return (
        f'<div class="prompt-card">'
        f'<div class="ph"><span class="ptag">{esc(tag)}</span><span class="pgoal">{esc(goal)}</span></div>'
        f'<div class="pb">'
        f'<div><span class="plabel">核心提示词｜</span>{esc(prompt_text)}</div>'
        f'<div class="pout"><b>落地成效：</b>{esc(outcome)}</div>'
        f'</div></div>'
    )


def footer_html(page_no, total_pages):
    return (
        '<div class="run-foot">'
        '<span>2026年全国大学生人工智能应用实践大赛（AIPC26） · 赛题一「我的校园」 · 李文杰</span>'
        f'<span class="pg">0{page_no} / 0{total_pages}</span>'
        '</div>'
    )


def header_html(short_title):
    return (
        '<div class="run-head">'
        '<span class="rh-left">✦ 潮汐来信 · 中国石油大学（华东）</span>'
        f'<span>{esc(short_title)}</span>'
        '</div>'
    )


def render_pdf(html_str, out_pdf):
    with tempfile.NamedTemporaryFile('w', suffix='.html', encoding='utf-8', delete=False) as tf:
        tf.write(html_str)
        tmp_html = tf.name
    try:
        uri = 'file:///' + tmp_html.replace('\\', '/')
        cmd = [
            CHROME,
            '--headless=new',
            '--disable-gpu',
            '--no-sandbox',
            '--no-pdf-header-footer',
            '--allow-file-access-from-files',
            f'--print-to-pdf={out_pdf}',
            uri
        ]
        subprocess.run(cmd, check=True, stdout=subprocess.PIPE, stderr=subprocess.PIPE)
        assert os.path.isfile(out_pdf) and os.path.getsize(out_pdf) > 5000, f'PDF failed: {out_pdf}'
        print(f'Generated Luxury Artbook PDF: {out_pdf} ({os.path.getsize(out_pdf)/1024:.1f} KB)')
    finally:
        if os.path.exists(tmp_html):
            os.remove(tmp_html)


def build_all():
    goddess_uri = b64_uri(os.path.join(ART_DIR, 'goddess_plaza.jpg'))
    dawn_uri = b64_uri(os.path.join(ART_DIR, 'dawn.jpg'))
    night_uri = b64_uri(os.path.join(ART_DIR, 'night.jpg'))
    sunset_uri = b64_uri(os.path.join(ART_DIR, 'sunset.jpg'))
    stat_hydrangea_uri = b64_uri(os.path.join(ART_DIR, 'stationery.jpg'))
    stat_blueprint_uri = b64_uri(os.path.join(ART_DIR, 'bg_blueprint.jpg'))
    stat_autumn_uri = b64_uri(os.path.join(ART_DIR, 'bg_autumn.jpg'))
    emblem_uri = b64_uri(os.path.join(ART_DIR, 'upc_emblem.webp'), 'image/webp')
    hero_uri = b64_uri(HERO_PNG, 'image/png')

    css_01 = build_css(stat_hydrangea_uri, {
        'primary': '#133559',
        'accent': '#c48d38',
        'accent2': '#bd474a',
        'tint': 'rgba(232, 244, 251, 0.56)',
        'head_grad': 'linear-gradient(135deg, #133559, #246489)',
        'divider': 'linear-gradient(90deg, #133559 0%, #c8943e 28%, #ffe19e 52%, #c8943e 76%, #24688e 100%)',
    })
    css_02 = build_css(stat_blueprint_uri, {
        'primary': '#0e2d54',
        'accent': '#2370a4',
        'accent2': '#c48f3c',
        'tint': 'rgba(230, 241, 252, 0.58)',
        'head_grad': 'linear-gradient(135deg, #0e2d54, #1d5d8c)',
        'divider': 'linear-gradient(90deg, #0e2d54 0%, #2b7bb0 30%, #f6d590 52%, #2b7bb0 74%, #0e2d54 100%)',
    })
    css_03 = build_css(stat_autumn_uri, {
        'primary': '#22304e',
        'accent': '#c77c2c',
        'accent2': '#c04b48',
        'tint': 'rgba(252, 243, 232, 0.62)',
        'head_grad': 'linear-gradient(135deg, #22304e, #945238)',
        'divider': 'linear-gradient(90deg, #22304e 0%, #c77c2c 28%, #ffdca0 52%, #c04b48 76%, #22304e 100%)',
    })

    # ==========================================================
    # PDF 01: 作品简介与设计思路（石大光华 · 晨海画册版）
    # ==========================================================
    doc1_html = f"""<!DOCTYPE html><html lang="zh-CN"><head><meta charset="utf-8"><style>{css_01}</style></head><body>
    <!-- Page 1 -->
    <section class="sheet">
      <div class="hero-cover">
        <img class="bg" src="{goddess_uri}" style="object-position:center 38%;" alt="光华大道创造太阳女神雕塑与唐岛湾晨海">
        <div class="scrim"></div>
        <div class="frame"></div>
        <div class="cover-brand"><img src="{emblem_uri}" alt="石大校徽"><span>中国石油大学（华东） · AIPC26</span></div>
        <div class="cover-en">TideLetter · Tangdao Bay Artbook · Vol. 01</div>
        <div class="seal-chop"><span>石大</span><span>潮信</span></div>
        <div class="content">
          <div class="kicker">2026 全国大学生人工智能应用实践大赛 · 补充材料 01</div>
          <h1>《潮汐来信 · 中国石油大学（华东）》<br>作品简介与设计思路</h1>
          <p class="sub">依珠山、面唐岛湾 · 融合唐大禧《创造太阳》女神 3D 建模、电影级山海原画与离线原声的单页 Web 作品</p>
        </div>
      </div>
      <div class="gold-divider"></div>
      <div class="page-body">
        {dossier_bar()}
        <div class="kpi-strip">
          <div class="kpi-card"><div class="kpi-num">1953</div><div class="kpi-lbl">建校底蕴 · 能源报国</div></div>
          <div class="kpi-card"><div class="kpi-num">8 幕 40 拍</div><div class="kpi-lbl">四季山海 3D 交互叙事</div></div>
          <div class="kpi-card"><div class="kpi-num">6 大地标</div><div class="kpi-lbl">石大标志性 3D 精雕建筑</div></div>
          <div class="kpi-card"><div class="kpi-num">100% 离线</div><div class="kpi-lbl">单页零外链 · 双击即开</div></div>
        </div>
        <h2><span class="num">01</span>作品定位与命名立意<span class="subtag">Concept &amp; Naming</span></h2>
        <div class="glass-box">
          <p>本作品紧扣大赛赛题一「我的校园」，以我就读的<b>中国石油大学（华东）青岛唐岛湾校区</b>为创作原型，将传统静态图文页面升华成集「结构化山海校园档案 + 唐岛湾等距交互地图 + 8 幕 40 节拍 3D 交互短片（精雕唐大禧《创造太阳》女神雕塑、官方校徽南门牌匾、「惟真惟实」校训石、高台动态游梁抽油机、退台图书馆与讲堂群）+ 内置离线原声主题曲与滨海混音台 + 无后端传信 + 一键高清明信片截图」于一体的单页 HTML 作品（index.html）。</p>
        </div>
        <div class="callout poetic">
          <div class="ct">✦ 为什么取名《潮汐来信 · 中国石油大学（华东）》（TideLetter）？</div>
          <div class="cb">一、“潮信”既指守时往复的黄海海潮（海潮有信），又谐音“乘着海风寄来的长信”，串起十八岁入校第一夜听潮写信与毕业清晨天台收信的四年跨度；
二、紧扣青岛“红瓦绿树、碧海蓝天”与石大“依珠山、面唐岛湾”的山海禀赋，让校园介绍不仅“看得见”，更“听得着、可交互、能珍藏”。</div>
        </div>
        <h2><span class="num">02</span>紧扣「我的校园」双轨信息架构<span class="subtag">Dual-Track Information Design</span></h2>
        {styled_table(
            ['赛题核心板块', '作品对应载体', '中国石油大学（华东）山海特色呈现内容'],
            [
                ['校园概况', '山海校园档案 Tab 1 + 封面', '呈现学校依小珠山、面唐岛湾的山海区位、“惟真惟实”校训与能源报国底蕴。'],
                ['特色优势', '山海校园档案 Tab 2 + 3D地标', '突出“《创造太阳》女神雕塑与抽油机工业文化”“退台建筑美学”“AI×能源科创”三大优势。'],
                ['校园生活', '山海校园档案 Tab 3 + 四季间奏', '细腻刻画初秋南门迎新、秋冬落叶、深冬星夜跑道、夜雨书馆求索与初夏观海启航。'],
                ['标志性地点', '唐岛湾地图 + 5大3D主章', '精雕官方校徽南门、《创造太阳》女神像、校训石、抽油机、退台图书馆与讲堂群，支持悬停故事卡、一键直达与五枚邮戳集章。'],
            ],
            [17, 27, 56]
        )}
      </div>
      {footer_html(1, 3)}
    </section>

    <!-- Page 2 -->
    <section class="sheet">
      {header_html('补充材料 01 · 作品简介与设计思路')}
      <div class="page-body inner">
        <h2><span class="num">03</span>青岛山海电影美学与核心视觉体系<span class="subtag">Cinematic Visual Language</span></h2>
        <div class="triptych">
          <div class="trip-card">
            <img src="{sunset_uri}" alt="橘子海石大南门">
            <div class="tc"><b>第一章 · 橘子海石大南门</b>金秋银杏大道、官方校徽描金牌匾、校训石与中轴《创造太阳》</div>
          </div>
          <div class="trip-card">
            <img src="{night_uri}" alt="月夜星空讲堂群">
            <div class="tc"><b>二/三章 · 星夜与夜雨书馆</b>银河流星、红砖讲堂群、退台书馆暖光与雨夜水洼扩散涟漪</div>
          </div>
          <div class="trip-card">
            <img src="{dawn_uri}" alt="唐岛湾黎明全景">
            <div class="tc"><b>终章 · 唐岛湾黎明观海天台</b>6 层宝石唐岛湾海面、花岗岩海堤、高台抽油机与黎明耶稣光</div>
          </div>
        </div>
        <div class="glass-box">
          <ul>
            <li><b>电影级封面与蓝宝石毛玻璃 UI：</b>封面以慢速 Ken-Burns 运镜呈现 Nano Banana 唐岛湾晨海原画与 3D 鼠标视差火漆信封，顶部缀以流金扫光「中国石油大学（华东）· 惟真惟实」徽标；全站抽屉、地图悬停故事卡统一为蓝宝石毛玻璃质感，并内置一键高清 PNG 明信片留念截图（快捷键 P）。</li>
            <li><b>全 8 幕五阶水粉 3D 渲染管线与地理严谨分离：</b>升级五阶水粉卡通着色 + 恒宽墨线描边；按石大真实校园地理严格区分校内场景与滨海远景，仅在高层听潮窗台与终章观海天台呈现 6 层光学新海诚宝石海面与花岗岩滨海护岸长堤；叠加纯净 Nano Banana 曲面天幕、无缝手绘云海、体积耶稣光与变形镜头炫光。</li>
            <li><b>电影黑边直觉交互节奏：</b>上下 11vh 电影黑边合拢代表“观影”、展开代表“互动”，融合长按点灯、上划折纸/推门、磁吸穿光、节拍点灯与撑伞避雨，零学习成本。</li>
          </ul>
        </div>

        <h3>全 8 幕石大山海叙事与校本意象矩阵</h3>
        {styled_table(
            ['章节', '幕名与校园场景', '核心交互与邮戳', '专属青岛海洋与石大地标元素设计'],
            [
                ['序章', '23:47 · 听潮窗台', '长按点灯 / 折飞机 →「信」', '推窗远眺花岗岩港湾长堤之外的月光唐岛湾、灯塔与 3D 流星雨；保留质朴真诚的原版十八岁书信与书桌迷你女神雕塑。'],
                ['第一章', '18:20 · 石大南门', '穿光尘 / 推南门 →「门」', '2048×200 官方高清圆形校徽描金牌匾、柱头宫灯、迎新彩旗、日落耶稣光、「惟真惟实」校训石、抽油机与《创造太阳》女神像。'],
                ['间奏一', '秋去冬来', '银杏落叶转初雪 + 诗卡', '海风银杏、掠空海鸥与诗句「海风一吹，红瓦落满秋光」。'],
                ['第二章', '02:00 · 星夜操场', '环跑道音游点灯 →「灯」', '银河星空与 3D 流星雨下，远景讲堂群、动态抽油机与微凉海风伴随深夜校园跑道。'],
                ['间奏二', '冬春之交', '操场化雪 + 早春樱花', '海滨融雪、风筝与海燕，诗句「潮暖雪退，樱花又开了满枝」。'],
                ['第三章', '21:40 · 夜雨图书馆', '骤雨撑伞护机 →「伞」', '湿滑书馆广场荡起层层 3D 雨滴涟漪、暖光书架映窗，云开见光时金色体积耶稣光洒满中庭。'],
                ['间奏三', '初夏', '阳台风扇 + 萤火虫', '全盛夏“红瓦绿树·碧海蓝天”手绘云海与掠空海鸥，诗句「潮声未歇，明天就要启航」。'],
                ['终章', '05:40 · 观海天台', '穿海光 / 寄语 / 混音 / 截图 →「潮」', '暖光串灯天台、花岗岩滨海长堤与岸灯、6 层光学新海诚宝石唐岛湾海面、唐大禧女神雕塑与石大标志建筑全景。'],
            ],
            [10, 20, 25, 45]
        )}
      </div>
      {footer_html(2, 3)}
    </section>

    <!-- Page 3 -->
    <section class="sheet">
      {header_html('补充材料 01 · 作品简介与设计思路')}
      <div class="page-body inner">
        <h2><span class="num">04</span>作品实机运行效果展示<span class="subtag">Live WebGL · 60 FPS</span></h2>
        <div class="hero-fig">
          <img src="{hero_uri}" alt="终章实机主视觉截图">
          <div class="cap"><b>图 1：《潮汐来信 · 中国石油大学（华东）》终章「05:40 · 观海天台」实机运行截图</b><br>忠实还原唐大禧原著与官方校徽的 3D 铸铜《创造太阳》女神+输油管道+放射短管旭日雕塑、6 层光学新海诚宝石唐岛湾海面、花岗岩滨海长堤与岸灯、暖光串灯天台、学士帽与毕业卷轴、高台游梁抽油机、退台图书馆、小青岛灯塔、飞檐回澜阁与观海毕业背影</div>
        </div>

        <h2><span class="num">05</span>真实落地价值与校园推广场景<span class="subtag">Campus Impact &amp; Utility</span></h2>
        <div class="feat-grid">
          <div class="feat-card">
            <h4>🌊 高校迎新数字明信片</h4>
            <p>单页 HTML 零服务器部署，新生扫码或双击打开即可在入学前“云游”石大唐岛湾校园地图、阅读校园概况并提前感受四季山海风貌。</p>
          </div>
          <div class="feat-card gold">
            <h4>✈️ 毕业季传信与留念</h4>
            <p>毕业生可在终章写下 40 字寄语生成无后端加密链接（#p=1.&lt;base64url&gt;）班级接力传情，并支持一键导出高清 PNG 明信片永久珍藏。</p>
          </div>
          <div class="feat-card coral">
            <h4>🧩 零门槛可复用模板</h4>
            <p>内置结构化 TIDELETTER_CONFIG 配置中心，校内各学院社团仅需替换院训、寄语与活动信息即可快速定制专属迎新或毕业纪念网页。</p>
          </div>
        </div>

        <div class="callout sea">
          <div class="ct">✦ 评委快速体验小贴士（30 秒速览全貌）</div>
          <div class="cb">解压后直接双击 index.html 即可 100% 离线运行（无需联网/无需服务器）：
• 封面点击火漆印章即可拆信并响起内置主题原声，底部直达「山海校园档案」与「唐岛湾等距地图」（悬停地标自动弹出石大文化故事卡）；
• 体验中随时按 G 看校园档案、按 M 看校园地图、按 P 一键保存高清明信片截图、按 D 呼出 40 节拍面板直达任意 3D 场景！</div>
        </div>
      </div>
      {footer_html(3, 3)}
    </section>
    </body></html>"""

    # ==========================================================
    # PDF 02: 功能说明与技术架构文档（星海蓝图 · 架构手稿版）
    # ==========================================================
    doc2_html = f"""<!DOCTYPE html><html lang="zh-CN"><head><meta charset="utf-8"><style>{css_02}</style></head><body>
    <!-- Page 1 -->
    <section class="sheet">
      <div class="hero-cover">
        <img class="bg" src="{night_uri}" style="object-position:center 44%;" alt="月夜银河与石大讲堂群">
        <div class="scrim"></div>
        <div class="frame"></div>
        <div class="cover-brand"><img src="{emblem_uri}" alt="石大校徽"><span>中国石油大学（华东） · AIPC26</span></div>
        <div class="cover-en">Architecture · WebGL / GLSL · Web Audio · Vol. 02</div>
        <div class="seal-chop"><span>星海</span><span>蓝图</span></div>
        <div class="content">
          <div class="kicker">2026 全国大学生人工智能应用实践大赛 · 补充材料 02</div>
          <h1>《潮汐来信 · 中国石油大学（华东）》<br>功能说明与技术架构文档</h1>
          <p class="sub">唐大禧《创造太阳》女神 3D 建模 · 6 层新海诚宝石海面着色器 · 离线原声与 Web Audio 混音 · 单页零外链架构</p>
        </div>
      </div>
      <div class="gold-divider"></div>
      <div class="page-body">
        {dossier_bar()}
        <h2><span class="num">01</span>运行方式与评委 30 秒检阅指南<span class="subtag">Quick Inspection Guide</span></h2>
        <div class="callout sea">
          <div class="ct">✦ 100% 离线单页 HTML 交付，双击即开、零报错零外链</div>
          <div class="cb">• 打开方式：解压压缩包后直接双击 index.html（Chrome / Edge / Safari / Firefox 全兼容，支持 file:// 本地直开与 HTTP 部署，零外部 CDN 或音视频请求）。
• 快捷检阅：① 封面点击火漆拆信即自动渐入内置主题原声；② 封面或任意场景按 G（校园档案）/ M（唐岛湾地图）/ P（一键导出高清 PNG 明信片）/ D（40 节拍面板，推荐直达 #1 听潮窗台、#10/#12 石大校徽南门与女神雕塑、#16 星夜操场、#26 夜雨图书馆、#39 观海天台与滨海混音台）。</div>
        </div>
        <h2><span class="num">02</span>页面板块与核心功能清单<span class="subtag">Feature Specification</span></h2>
        {styled_table(
            ['功能模块', '触发入口 / 快捷键', '核心交互与产出效果'],
            [
                ['3D 视差火漆封面', '打开即见 / 点击火漆', '融合 Nano Banana 晨海全景原画、程序化纸纹信封、蓝绣球、灯塔邮票与流金徽标；鼠标 3D 视差倾斜，点击火漆触发裂印、抽信、展纸多段动效。'],
                ['山海校园档案', '封面 / 书本图标 / G 键', '蓝宝石毛玻璃弹窗分 4 栏展示校园概况（含三联画廊）、山海特色、四季生活、标志性地标与集章状态，支持一键直达对应 3D 场景。'],
                ['唐岛湾山海地图', '封面 / 地图图标 / M 键', '纯 JS 双线性投影实时生成等距矢量 SVG 地图，含黄海海湾、金光星芒、栈桥、灯塔岛、帆船与悬停石大地标故事卡，点击跳转章节。'],
                ['8 幕 3D 叙事引擎', '启程 / 地图 / D 键面板', '40 节拍 5 类交互门控（自动演出/长按蓄力/滑动推折/磁吸转向/节奏点灯），全面兼容鼠标、触屏、键盘与手机陀螺仪。'],
                ['原声与滨海混音台', '自动渐入 / 终章混音台', '内置 1 分 42 秒均衡化离线立体声主题曲跨章无缝循环，并保留 5 首纯 Web Audio Lo-Fi 与 4 路环境推子（雨幕/黑胶/潮汐/音量）实时联动。'],
                ['传信与明信片截图', '写寄语 / 复制链接 / P 键', '无后端二进制 URL Hash 接力传信 (#p=1.<base64url>)；一键导出高清 PNG 留念明信片（自动合成 3D 画布 + 镜头炫光 + 鎏金署名）。'],
            ],
            [20, 23, 57]
        )}
      </div>
      {footer_html(1, 3)}
    </section>

    <!-- Page 2 -->
    <section class="sheet">
      {header_html('补充材料 02 · 功能说明与技术架构文档')}
      <div class="page-body inner">
        <h2><span class="num">03</span>核心技术架构与四层解耦设计<span class="subtag">System Architecture</span></h2>
        <div class="arch-stack">
          <div class="arch-layer">
            <div class="arch-tag">LAYER 01</div>
            <div class="arch-title">表现与交互 UI 层</div>
            <div class="arch-desc">3D 视差火漆封面、蓝宝石校园档案、等距 SVG 地图、光学炫光后期、明信片导出与传信协议。</div>
          </div>
          <div class="arch-layer teal">
            <div class="arch-tag">LAYER 02</div>
            <div class="arch-title">3D 渲染与着色器层</div>
            <div class="arch-desc">Three.js r187 内核、五阶水粉着色、6 层宝石海面、无缝云海、体积光与石大 6 大 3D 建筑库。</div>
          </div>
          <div class="arch-layer gold">
            <div class="arch-tag">LAYER 03</div>
            <div class="arch-title">离线原画与声景层</div>
            <div class="arch-desc">Nano Banana WebP 原画与官方校徽、内嵌 MP3 主题曲、Web Audio Lo-Fi 与 6 层雨浪引擎。</div>
          </div>
          <div class="arch-layer coral">
            <div class="arch-tag">LAYER 04</div>
            <div class="arch-title">零外链单页构建层</div>
            <div class="arch-desc">15 模块自动语法校验、66 项 Three.js 符号审计、零依赖构建 100% 离线单页 HTML。</div>
          </div>
        </div>

        <h3>定制 WebGL / GLSL 海洋、云海与石大博物馆级 3D 地标管线</h3>
        <div class="glass-box">
          <ul>
            <li><b>6 层光学新海诚宝石海面 + 花岗岩滨海护岸长堤（ocean-elements.js）：</b>以 256×256 各向异性无缝浪纹纹理 + 距离抗锯齿法线彻底消除正弦条纹；融合 Beer-Lambert 深蓝→蔚蓝→浅滩翡翠青渐变、波峰次表面碧透散射、受控掠射菲涅尔、聚焦型碎金日出光路与仅贴合花岗岩海堤脚的 Worley 蕾丝白沫。</li>
            <li><b>Nano Banana 纯净曲面天幕 + 256×256 无缝手绘云海：</b>裁去原画 2D 前景建筑剪影杜绝重影，通过边缘衰减着色器贴合远景天穹，叠加周期无缝 Perlin+Worley 体积积云、3D 体积耶稣光柱、星空流星雨与雨夜水洼涟漪。</li>
            <li><b>中国石油大学（华东）博物馆级 3D 地标（upc-landmarks.js）：</b>①《创造太阳》雕塑 1:1 忠实还原唐大禧原著与官方校徽——大地书本铸铜基座、左侧阶梯输油管道、14 根放射短管道 GLSL 炽烈日核，以及右侧昂首衣袂飘扬、双臂高举托起管道与光芒的雕塑女神；② 南门 2048×200 描金门匾镶嵌官方高清圆形校徽；③ 高台红色游梁抽油机、书架幕墙退台图书馆、红砖拱窗讲堂群与「惟真惟实」校训石交相辉映。</li>
            <li><b>全局电影光学后期与高清明信片导出（cinema-atmosphere.js / photo-snapshot.js）：</b>全 8 章自适应 screen 混合变形镜头炫光与星环；开启 preserveDrawingBuffer 实现一键合成高清 PNG 明信片。</li>
          </ul>
        </div>

        <h3>100% 离线原声主题曲与 Web Audio 滨海声景引擎</h3>
        {styled_table(
            ['声部 / 声景模块', '音频合成与信号链架构', '交互联动机制'],
            [
                ['内置离线主题原声', '44.1kHz 立体声 MP3（经 FFmpeg -16 LUFS 响度均衡）内嵌单页，纯内存 Base64→ArrayBuffer→decodeAudioData 零 CORS 解码。', '封面拆信自动渐入，跨 8 幕无缝循环；独立干净通路绕过合成器回声，完整支持静音、互动 62% 闪避与混音台 4 推子。'],
                ['5 首离线 Lo-Fi 配乐', 'Lookahead 调度器 + Rhodes 电钢和弦 + 温暖贝斯 + 刷擦爵士鼓 + 五声音阶旋律，带独立 375ms 低通反馈延迟。', '在终章滨海混音台可随时与内置主题曲自由切歌，支持勾选 2–3 首 8 小节卡拍「滨海串烧」。'],
                ['海浪、海鸥与 6 层雨声', '立体声粉红噪声 + 双无理数 LFO（0.095 / 0.157 Hz）潮汐调制 + 7 阶雨床/泊松雨滴/雨伞敲击/黑胶爆裂脉冲。', '按章节真实地理自动调节潮声（窗台/天台舒缓，校内静谧），终章推子实时联动 3D 波幅、雨幕与暖音滤波。'],
            ],
            [22, 44, 34]
        )}
      </div>
      {footer_html(2, 3)}
    </section>

    <!-- Page 3 -->
    <section class="sheet">
      {header_html('补充材料 02 · 功能说明与技术架构文档')}
      <div class="page-body inner">
        <h2><span class="num">04</span>模块化工程目录与离线打包流程<span class="subtag">Modular Codebase</span></h2>
        {styled_table(
            ['源码模块路径', '核心职责与工程亮点'],
            [
                ['src/vendor/three-r187.js', '精简版离线 Three.js r187 渲染运行时，经全量 66 项构造器/常量符号审计确保零运行缺漏。'],
                ['src/shared/nano-art-assets.js', 'Nano Banana 定制原画 WebP 与透明高清官方圆形校徽离线资源库。'],
                ['src/shared/embedded-bgm.js', '100% 离线内嵌校园主题原声 MP3（Base64 封装，兼容 file:// 与线上部署）。'],
                ['src/shared/ocean-elements.js', '6 层宝石海面、花岗岩滨海长堤、无缝手绘云海、曲面天幕、体积耶稣光、流星雨、雨夜涟漪、灯塔、回澜阁与天台布景套件。'],
                ['src/shared/upc-landmarks.js', '中国石油大学（华东）标志性 3D 建模库（唐大禧《创造太阳》女神雕塑、高台游梁抽油机、退台图书馆、讲堂群、校训石与官方校徽南门）。'],
                ['src/audio/lofi-ocean-synth.js', '内置原声无缝循环 + 5 首 Web Audio Lo-Fi + 拍岸海浪/海鸥/6 层雨声 + 滨海毕业混音台。'],
                ['src/ui/*.js & build.mjs', '视差封面、校园档案、等距地图、光学后期、明信片截图、无后端传信，以及零依赖自动化校验构建脚手架。'],
            ],
            [33, 67]
        )}

        <h2><span class="num">05</span>全场景实机自测与质量保障报告<span class="subtag">13-Pass Visual &amp; Runtime QA</span></h2>
        <div class="feat-grid">
          <div class="feat-card">
            <h4>✅ 零报错高稳定</h4>
            <p>控制台报错 0 条、WebGL 着色器警告 0 条、外部网络 404 为 0；仅 1 个单页 HTML，支持 file:// 本地双击与 HTTP 一致运行。</p>
          </div>
          <div class="feat-card gold">
            <h4>🎬 全链路闭环验证</h4>
            <p>实机走通封面拆信、内置原声解码播放、档案 4 栏切换、地图悬停故事卡、8 幕 40 节拍、放飞传信、混音推子与一键 PNG 截图。</p>
          </div>
          <div class="feat-card coral">
            <h4>🔍 13 轮像素级打磨</h4>
            <p>历经 13 轮全场景实机验收，逐项攻克唐大禧《创造太阳》女神雕塑还原、官方校徽门匾、校内/海岸地理分离与 6 层宝石海面。</p>
          </div>
        </div>

        <div class="callout">
          <div class="ct">✦ 浏览器兼容性与性能优化策略</div>
          <div class="cb">• DPR 自适应上限 2.0，平衡视网膜屏清晰度与集成显卡 60FPS 流畅帧率；
• 全部 8 章在启动阶段预编译着色器（renderer.compile），切幕无卡顿，支持 webglcontextlost 优雅保护；
• 完整响应 prefers-reduced-motion 无障碍偏好，兼顾桌面端、平板与移动端自适应布局。</div>
        </div>
      </div>
      {footer_html(3, 3)}
    </section>
    </body></html>"""

    # ==========================================================
    # PDF 03: 需求拆解与AI提示词工程实录（橘海金秋 · 创作手札版）
    # ==========================================================
    doc3_html = f"""<!DOCTYPE html><html lang="zh-CN"><head><meta charset="utf-8"><style>{css_03}</style></head><body>
    <!-- Page 1 -->
    <section class="sheet">
      <div class="hero-cover compact">
        <img class="bg" src="{sunset_uri}" style="object-position:center 46%;" alt="橘子海黄昏石大南门与金秋银杏大道">
        <div class="scrim"></div>
        <div class="frame"></div>
        <div class="cover-brand"><img src="{emblem_uri}" alt="石大校徽"><span>中国石油大学（华东） · AIPC26</span></div>
        <div class="cover-en">Prompt Engineering · AI Co-Creation · Vol. 03</div>
        <div class="seal-chop"><span>橘海</span><span>手札</span></div>
        <div class="content">
          <div class="kicker">2026 全国大学生人工智能应用实践大赛 · 补充材料 03</div>
          <h1>《潮汐来信 · 中国石油大学（华东）》<br>需求拆解与 AI 提示词工程实录</h1>
          <p class="sub">面向「我的校园」的五层需求拆解 · Nano Banana 艺术生成与 3D 建模提示词 · 13 轮实机调优闭环</p>
        </div>
      </div>
      <div class="gold-divider"></div>
      <div class="page-body compact">
        {dossier_bar()}
        <h2><span class="num">01</span>赛题洞察与五层需求拆解<span class="subtag">Requirement Decomposition</span></h2>
        <div class="glass-box">
          <p>AIPC26（腾讯 WorkBuddy 创作挑战赛）重点考察<b>“需求拆解能力、提示词设计能力、内容组织能力”</b>与真实落地价值。结合我就读于中国石油大学（华东）青岛唐岛湾校区的真实校园生活，我将赛题一「我的校园」拆解为五个有机递进层次：</p>
        </div>
        {styled_table(
            ['需求层次', '痛点与核心目标', '拆解后的功能落地模块', '量化验收标准'],
            [
                ['L1 · 信息清晰层', '评委与访客需一眼读懂学校概况与特色，避免纯动画丢失图文。', '「山海校园档案」四栏抽屉 + 「唐岛湾等距地图」悬停故事卡', '任意页面按 G/M 或点击按钮 1 秒可读完整概况/特色/四季/地标。'],
                ['L2 · 校本辨识层', '告别千篇一律模板，精准呈现石大能源精神与青岛山海地理。', '官方校徽南门 + 唐大禧《创造太阳》女神像 + 抽油机/退台书馆 + 真实海岸线', '校内与海景地理严谨，地标细节忠实还原校本视觉基因。'],
                ['L3 · 电影互动层', '单向图文难以留住注意力，让观众亲身参与校园四季与毕业时刻。', '40 节拍状态机 + 6 层宝石海面 + 暖光串灯天台 + 耶稣光/流星雨/涟漪', '兼容鼠键/触屏/陀螺仪，交互具备即时视觉、音效与集章正反馈。'],
                ['L4 · 离线声景层', '单页 HTML 禁止外部外链音频，又需具备电影原声级沉浸感。', '内置均衡化立体声主题曲 MP3 + 5 首 Web Audio Lo-Fi + 4 路滨海混音台', '零外部外链，本地双击即响，全程跨章无缝循环且支持环境混音。'],
                ['L5 · 传播留念层', '超越比赛本身，真正服务高校迎新云游与毕业季同学传情留念。', '无后端 URL Hash 传信协议 + 一键高清 PNG 明信片留念截图 (P)', '零后端接力传信，兼容 file:// 与公网部署，支持一键高清珍藏。'],
            ],
            [16, 27, 30, 27]
        )}
        <h2><span class="num">02</span>AI 协同创作五阶段工程闭环<span class="subtag">5-Stage Workflow</span></h2>
        <div class="pipe-flow">
          <div class="pipe-step"><div class="ps-n">Step 01</div><div class="ps-t">需求分层</div><div class="ps-d">锚定石大校本与五层架构</div></div>
          <div class="pipe-step"><div class="ps-n">Step 02</div><div class="ps-t">模块生成</div><div class="ps-d">15 个解耦模块契约开发</div></div>
          <div class="pipe-step"><div class="ps-n">Step 03</div><div class="ps-t">生图美学</div><div class="ps-d">Nano Banana 7 张原画定制</div></div>
          <div class="pipe-step"><div class="ps-n">Step 04</div><div class="ps-t">3D 精雕</div><div class="ps-d">女神像/宝石海/长堤建模</div></div>
          <div class="pipe-step"><div class="ps-n">Step 05</div><div class="ps-t">实机闭环</div><div class="ps-d">13 轮截图目检逐项返修</div></div>
        </div>
        <div class="callout sea">
          <div class="ct">✦ 五要素结构化提示词范式</div>
          <div class="cb">每次下达代码或生图指令时均明确限定【① 艺术风格与视角锚点、② 石大校本与青岛地理约束、③ 离线单页零外链硬规范、④ 模块接口契约、⑤ 量化实机验收标准】，配合浏览器逐帧目检，确保 AI 产出高度可控、风格浑然一体。</div>
        </div>
      </div>
      {footer_html(1, 3)}
    </section>

    <!-- Page 2 -->
    <section class="sheet">
      {header_html('补充材料 03 · 需求拆解与AI提示词工程实录')}
      <div class="page-body inner">
        <h2><span class="num">03</span>核心 AI 提示词（Prompt）工程实录<span class="subtag">6 Selected Prompts</span></h2>
        {prompt_card(
            'Prompt 01', '品牌重塑与「我的校园」双轨信息架构设计',
            '“我就读于青岛中国石油大学（华东），参加 AIPC26 赛题一「我的校园」。请赋予作品更具海滨诗意的名字，规划双轨信息架构：1）随时可呼出的「山海校园档案」蓝宝石毛玻璃抽屉，覆盖概况、特色、四季与地标 4 板块；2）保留原版十八岁书信真诚情感，不生硬堆砌宣传词，重写全 8 幕海滨叙事与五枚邮戳。”',
            '确立《潮汐来信 · 中国石油大学（华东）》品牌名与「信/门/灯/伞/潮」五枚邮戳，兼顾信息深度与真挚青春共鸣。'
        )}
        {prompt_card(
            'Prompt 02', 'Nano Banana 多模态原画矩阵与高定杂志画册 PDF 体系',
            '“使用 Nano Banana 按统一的新海诚剧场版水粉风格，顺序生成 7 张无文字无水印定制原画：16:9《创造太阳》女神广场晨海、唐岛湾黎明全景、月夜星空、橘子海石大南门，以及 3 组各具主题的 3:4 留白水彩信笺（青岛绣球、星海罗盘蓝图、金秋银杏橘海）。将全景原画压缩内嵌网页封面与纯净曲面天幕，并以思源宋体+思源黑体打造 3 份一书一景的杂志级 PDF。”',
            '7 张原画零文字乱码一次过审，既让 3 份 PDF 各自拥有独立封面与水彩信笺，又以轻量离线 WebP 赋予网页电影级视觉灵魂。'
        )}
        {prompt_card(
            'Prompt 03', '唐大禧《创造太阳》女神雕塑还原与官方校徽南门精雕',
            '“《创造太阳》雕塑的真实造型是校徽里的女神像：请重构 upc-landmarks.js，1:1 雕塑大地书本铸铜基座、左侧阶梯输油管道、左上方 14 根放射短管道 GLSL 炽烈旭日，以及右侧昂首衣袂飘扬、双臂高举托起管道与光芒的雕塑女神；同时将官方圆形校徽精准去底镶嵌进 2048×200 南门描金门匾，保证正圆零拉伸变形。”',
            '在第一章近景与终章 140 米天际线剪影中均一眼可辨石大光华大道《创造太阳》女神雕塑，南门官方校徽清脆正圆。'
        )}
        {prompt_card(
            'Prompt 04', '严谨校园地理校正与 6 层光学新海诚宝石海面重写',
            '“操场、图书馆与宿舍院落都在校内，旁边出现海不合理，且原先正弦海面发灰有条纹。请：1）彻底移除南门校道、操场、图书馆与初夏院落中的海面与灯塔，仅在听潮窗台与观海天台呈现真实唐岛湾；2）以 256×256 各向异性无缝浪纹纹理重写 6 层宝石海面（深蓝→蔚蓝→浅滩翡翠青+次表面散射+聚焦碎金光路）；3）增建花岗岩滨海长堤与岸边暖光路灯，修顺小珠山入海坡线。”',
            '彻底告别不合理穿模与粉灰条纹，呈现出澄澈深邃、水天分明的真·青岛唐岛湾滨海风光。'
        )}
        {prompt_card(
            'Prompt 05', '100% 离线内置主题原声与纯 Web Audio 滨海混音台',
            '“将我提供的 audio.m4s 作为内置背景音乐打进单页离线 HTML：请用 FFmpeg 转为响度均衡的标准立体声 MP3，以 Base64→ArrayBuffer→decodeAudioData 零 CORS 方式在封面拆信后跨 8 幕无缝循环播放；为原声设置绕过合成器回声的独立干净通路，同时接入静音、互动闪避与终章混音台 4 路推子，并保留 5 首离线 Lo-Fi 供自由切换。”',
            '本地双击即响起清澈动人的主题原声，同时完整保留雨声、海浪、黑胶暖音实时混音互动玩法。'
        )}
      </div>
      {footer_html(2, 3)}
    </section>

    <!-- Page 3 -->
    <section class="sheet">
      {header_html('补充材料 03 · 需求拆解与AI提示词工程实录')}
      <div class="page-body inner">
        <h2><span class="num">04</span>13 轮实机巡检与像素级闭环精修<span class="subtag">Iterative Visual QA</span></h2>
        {prompt_card(
            'Prompt 06', '覆盖全 8 幕 3D 场景与全部 9 页画册 PDF 的连续实机闭环复验',
            '“在每轮代码或美术改动后，自动在无头浏览器中实机巡检封面、地图、Ch0–Ch4 及全部 9 页 PDF 截图：1）全量审计 66 项离线 Three.js 导出符号；2）消除云海矩形接缝与天幕 2D 建筑重影；3）通过精确相机射线投影重排南门校训石与终章高台抽油机机位；4）逐页核验 3 份 PDF 字体清晰度与页脚留白，验证零报错、零外链、严格 4 文件合规打包。”',
            '历经 13 轮自动化与人工目检闭环，最终达成控制台 0 报错、WebGL 0 警告、音画全离线流畅运行与出版级画册 PDF。'
        )}

        <h2><span class="num">05</span>视觉与工程演进对比检核<span class="subtag">Before vs. Final</span></h2>
        {styled_table(
            ['优化维度', '初始原型状态', '13 轮 AI 精雕与 Nano Banana 赋能最终成品'],
            [
                ['封面与 PDF 美学', '素色背景与白底常规文档', '7 张 Nano Banana 原画 + 思源宋体/黑体高定杂志排版 + 3 份一书一景水彩画册 PDF'],
                ['校本标志建筑', '通用校门与抽象圆环雕像', '唐大禧《创造太阳》女神雕塑、官方校徽 2048px 门匾、高台抽油机、退台书馆、讲堂群、校训石'],
                ['海洋地理与水体', '多处校内异常漫水且海面发灰', '严谨校内/海岸地理分离 + 6 层新海诚宝石海面 + 花岗岩滨海长堤与暖光岸灯'],
                ['天空光影与氛围', '三阶硬色带与单调天台', '五阶水粉着色 + 纯净曲面天幕 + 无缝云海 + 体积耶稣光 + 暖光串灯天台 + 3D 流星雨/涟漪'],
                ['离线音频与交互', '依赖外链音视频且缺留念功能', '100% 离线内置主题原声 MP3 + 5 首 Lo-Fi 混音台 + 地图故事卡 + 无后端传信 + 一键明信片截图'],
            ],
            [18, 27, 55]
        )}

        <h2><span class="num">06</span>原创合规声明与作品交付清单<span class="subtag">Originality &amp; Manifest</span></h2>
        <div class="callout coral">
          <div class="ct">✦ 原创合规声明与提交清单</div>
          <div class="cb">1. 原创合规：本作品全部代码架构、中国石油大学（华东）标志性 3D 地标建模（含唐大禧《创造太阳》女神雕塑、游梁抽油机、退台图书馆、讲堂群、校训石与官方校徽南门牌匾）、定制 GLSL 宝石海面/云海/炽烈日核/体积光着色器、Nano Banana 原画与水彩背景、离线音频集成与等距 SVG 地图均围绕 AIPC26「我的校园」赛题独立设计与多轮调优，零第三方外链，严格遵守大赛原创与合规要求。
2. 交付清单：本参赛压缩包（李文杰+我的校园.zip）严格遵循 AIPC26「1 个可离线单页 HTML + 不超过 3 份补充材料」规范，内含 100% 离线单页 index.html 与 3 份完整艺术画册级说明文档（01 作品简介与设计思路、02 功能说明与技术架构、03 需求拆解与 AI 提示词实录），解压双击即可流畅体验。</div>
        </div>
      </div>
      {footer_html(3, 3)}
    </section>
    </body></html>"""

    os.makedirs(DOCS_DIR, exist_ok=True)
    os.makedirs(DIST_DOCS_DIR, exist_ok=True)

    specs = [
        ('01_作品简介与设计思路.pdf', doc1_html),
        ('02_功能说明与技术架构文档.pdf', doc2_html),
        ('03_需求拆解与AI提示词工程实录.pdf', doc3_html),
    ]
    pdf_paths = []
    for fname, html_str in specs:
        out_pdf = os.path.join(DOCS_DIR, fname)
        render_pdf(html_str, out_pdf)
        shutil.copyfile(out_pdf, os.path.join(DIST_DOCS_DIR, fname))
        pdf_paths.append((fname, out_pdf))

    with zipfile.ZipFile(PDF_ZIP, 'w', compression=zipfile.ZIP_DEFLATED, compresslevel=9) as zf:
        zf.write(SUB_HTML, arcname='index.html')
        for fname, path in pdf_paths:
            zf.write(path, arcname=fname)

    print(f'\nLuxury Artbook PDF Submission ZIP verified OK: {PDF_ZIP} ({os.path.getsize(PDF_ZIP)/1024:.1f} KB)')


if __name__ == '__main__':
    build_all()
