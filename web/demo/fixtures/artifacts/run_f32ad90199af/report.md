# GenePath 分析报告 · Apoptosis panel — TP53 通路复现 · 重跑

## 运行摘要

| 字段 | 值 |
|---|---|
| 运行 ID | `run_f32ad90199af` |
| 状态 | 已完成 |
| 物种 | Homo sapiens (`hsapiens`) |
| 输入基因数 | 6 |
| 显著条目 | 148 |
| 提交时间 | 2026-10-30 21:07:46 +0800 |
| 完成时间 | 2026-10-30 21:07:49 +0800 |
| 耗时 | 3.2 s |
| 数据源版本 | e114_eg62_p19_9dc92ac8 |
| 输入哈希 (sha256) | `460c9c480c9f91c941111cbce0104439a56b21a4b20b2ac4dbb642593256cb0c` |

## 运行参数

- 显著性阈值：0.05
- 多重检验校正：g_SCS
- 背景基因集：annotated
- 注释来源：GO:BP, KEGG

## 富集结果（按 p 值升序）

| # | 来源 | Term | 名称 | p 值 | 命中/查询 | Term 大小 |
|---|---|---|---|---|---|---|
| 1 | GO:BP | `GO:0072332` | intrinsic apoptotic signaling pathway by p53 class mediator | 7.028e-10 | 5/5 | 84 |
| 2 | KEGG | `KEGG:01524` | Platinum drug resistance | 1.886e-09 | 5/5 | 74 |
| 3 | KEGG | `KEGG:04115` | p53 signaling pathway | 2.021e-09 | 5/5 | 75 |
| 4 | GO:BP | `GO:0010212` | response to ionizing radiation | 7.892e-09 | 5/5 | 135 |
| 5 | GO:BP | `GO:0071478` | cellular response to radiation | 3.113e-08 | 5/5 | 177 |
| 6 | GO:BP | `GO:0072331` | signal transduction by p53 class mediator | 3.685e-08 | 5/5 | 183 |
| 7 | GO:BP | `GO:0010332` | response to gamma radiation | 1.097e-07 | 4/5 | 50 |
| 8 | GO:BP | `GO:0071479` | cellular response to ionizing radiation | 4.365e-07 | 4/5 | 70 |
| 9 | GO:BP | `GO:0097193` | intrinsic apoptotic signaling pathway | 5.977e-07 | 5/5 | 318 |
| 10 | GO:BP | `GO:0071214` | cellular response to abiotic stimulus | 7.537e-07 | 5/5 | 333 |
| 11 | GO:BP | `GO:0104004` | cellular response to environmental stimulus | 7.537e-07 | 5/5 | 333 |
| 12 | KEGG | `KEGG:05218` | Melanoma | 1.103e-06 | 4/5 | 73 |
| 13 | KEGG | `KEGG:05214` | Glioma | 1.300e-06 | 4/5 | 76 |
| 14 | KEGG | `KEGG:05220` | Chronic myeloid leukemia | 1.371e-06 | 4/5 | 77 |
| 15 | KEGG | `KEGG:05210` | Colorectal cancer | 2.253e-06 | 4/5 | 87 |
| 16 | GO:BP | `GO:0008630` | intrinsic apoptotic signaling pathway in response to DNA damage | 2.454e-06 | 4/5 | 107 |
| 17 | GO:BP | `GO:0009314` | response to radiation | 2.789e-06 | 5/5 | 432 |
| 18 | KEGG | `KEGG:01522` | Endocrine resistance | 3.360e-06 | 4/5 | 96 |
| 19 | GO:BP | `GO:0070230` | positive regulation of lymphocyte apoptotic process | 4.079e-06 | 3/5 | 18 |
| 20 | GO:BP | `GO:0070242` | thymocyte apoptotic process | 6.647e-06 | 3/5 | 21 |
| 21 | GO:BP | `GO:0090200` | positive regulation of release of cytochrome c from mitochondria | 6.647e-06 | 3/5 | 21 |
| 22 | GO:BP | `GO:0071480` | cellular response to gamma radiation | 1.299e-05 | 3/5 | 26 |
| 23 | GO:BP | `GO:0097190` | apoptotic signaling pathway | 1.602e-05 | 5/5 | 612 |
| 24 | GO:BP | `GO:2001242` | regulation of intrinsic apoptotic signaling pathway | 1.790e-05 | 4/5 | 175 |
| 25 | GO:BP | `GO:2000108` | positive regulation of leukocyte apoptotic process | 1.825e-05 | 3/5 | 29 |
| 26 | KEGG | `KEGG:05216` | Thyroid cancer | 3.432e-05 | 3/5 | 37 |
| 27 | KEGG | `KEGG:05200` | Pathways in cancer | 4.004e-05 | 5/5 | 530 |
| 28 | KEGG | `KEGG:05219` | Bladder cancer | 4.706e-05 | 3/5 | 41 |
| 29 | GO:BP | `GO:0090199` | regulation of release of cytochrome c from mitochondria | 4.931e-05 | 3/5 | 40 |
| 30 | KEGG | `KEGG:05202` | Transcriptional misregulation in cancer | 6.223e-05 | 4/5 | 198 |
| 31 | KEGG | `KEGG:05169` | Epstein-Barr virus infection | 6.610e-05 | 4/5 | 201 |
| 32 | KEGG | `KEGG:05203` | Viral carcinogenesis | 6.743e-05 | 4/5 | 202 |
| 33 | GO:BP | `GO:0042771` | intrinsic apoptotic signaling pathway in response to DNA damage by p53 class mediator | 8.089e-05 | 3/5 | 47 |
| 34 | GO:BP | `GO:0033365` | protein localization to organelle | 1.030e-04 | 5/5 | 887 |
| 35 | KEGG | `KEGG:05163` | Human cytomegalovirus infection | 1.039e-04 | 4/5 | 225 |
| 36 | GO:BP | `GO:0072717` | cellular response to actinomycin D | 1.049e-04 | 2/5 | 3 |
| 37 | GO:BP | `GO:0001836` | release of cytochrome c from mitochondria | 1.168e-04 | 3/5 | 53 |
| 38 | GO:BP | `GO:0006974` | DNA damage response | 1.299e-04 | 5/5 | 929 |
| 39 | KEGG | `KEGG:05213` | Endometrial cancer | 1.431e-04 | 3/5 | 59 |
| 40 | GO:BP | `GO:0043525` | positive regulation of neuron apoptotic process | 1.538e-04 | 3/5 | 58 |
| 41 | GO:BP | `GO:2001244` | positive regulation of intrinsic apoptotic signaling pathway | 1.620e-04 | 3/5 | 59 |
| 42 | GO:BP | `GO:0070231` | T cell apoptotic process | 1.706e-04 | 3/5 | 60 |
| 43 | KEGG | `KEGG:05217` | Basal cell carcinoma | 1.746e-04 | 3/5 | 63 |
| 44 | GO:BP | `GO:0070228` | regulation of lymphocyte apoptotic process | 1.794e-04 | 3/5 | 61 |
| 45 | GO:BP | `GO:0072716` | response to actinomycin D | 2.098e-04 | 2/5 | 4 |
| 46 | GO:BP | `GO:0070059` | intrinsic apoptotic signaling pathway in response to endoplasmic reticulum stress | 2.280e-04 | 3/5 | 66 |
| 47 | KEGG | `KEGG:05223` | Non-small cell lung cancer | 2.730e-04 | 3/5 | 73 |
| 48 | GO:BP | `GO:0097194` | execution phase of apoptosis | 3.097e-04 | 3/5 | 73 |
| 49 | GO:BP | `GO:0009628` | response to abiotic stimulus | 3.139e-04 | 5/5 | 1108 |
| 50 | KEGG | `KEGG:05212` | Pancreatic cancer | 3.209e-04 | 3/5 | 77 |
| 51 | GO:BP | `GO:0070245` | positive regulation of thymocyte apoptotic process | 3.497e-04 | 2/5 | 5 |
| 52 | GO:BP | `GO:2001233` | regulation of apoptotic signaling pathway | 3.856e-04 | 4/5 | 376 |
| 53 | GO:BP | `GO:0070227` | lymphocyte apoptotic process | 4.572e-04 | 3/5 | 83 |
| 54 | KEGG | `KEGG:05165` | Human papillomavirus infection | 4.859e-04 | 4/5 | 331 |
| 55 | GO:BP | `GO:0034644` | cellular response to UV | 5.273e-04 | 3/5 | 87 |
| 56 | GO:BP | `GO:0048145` | regulation of fibroblast proliferation | 5.458e-04 | 3/5 | 88 |
| 57 | GO:BP | `GO:2000106` | regulation of leukocyte apoptotic process | 5.648e-04 | 3/5 | 89 |
| 58 | KEGG | `KEGG:05222` | Small cell lung cancer | 5.677e-04 | 3/5 | 93 |
| 59 | KEGG | `KEGG:05215` | Prostate cancer | 8.421e-04 | 3/5 | 106 |
| 60 | GO:BP | `GO:0008637` | apoptotic mitochondrial changes | 8.787e-04 | 3/5 | 103 |
| 61 | GO:BP | `GO:0090400` | stress-induced premature senescence | 9.789e-04 | 2/5 | 8 |
| 62 | GO:BP | `GO:1903896` | positive regulation of IRE1-mediated unfolded protein response | 9.789e-04 | 2/5 | 8 |
| 63 | GO:BP | `GO:0048144` | fibroblast proliferation | 9.859e-04 | 3/5 | 107 |
| 64 | GO:BP | `GO:0010821` | regulation of mitochondrion organization | 1.258e-03 | 3/5 | 116 |
| 65 | GO:BP | `GO:0043067` | regulation of programmed cell death | 1.280e-03 | 5/5 | 1467 |
| 66 | GO:BP | `GO:0071887` | leukocyte apoptotic process | 1.291e-03 | 3/5 | 117 |
| 67 | GO:BP | `GO:0071482` | cellular response to light stimulus | 1.325e-03 | 3/5 | 118 |
| 68 | GO:BP | `GO:0080135` | regulation of cellular response to stress | 1.464e-03 | 4/5 | 525 |
| 69 | GO:BP | `GO:0043068` | positive regulation of programmed cell death | 1.486e-03 | 4/5 | 527 |
| 70 | GO:BP | `GO:0071236` | cellular response to antibiotic | 1.573e-03 | 2/5 | 10 |
| 71 | KEGG | `KEGG:05162` | Measles | 1.781e-03 | 3/5 | 136 |
| 72 | KEGG | `KEGG:04210` | Apoptosis | 1.781e-03 | 3/5 | 136 |
| 73 | GO:BP | `GO:0071456` | cellular response to hypoxia | 1.988e-03 | 3/5 | 135 |
| 74 | GO:BP | `GO:2001235` | positive regulation of apoptotic signaling pathway | 2.171e-03 | 3/5 | 139 |
| 75 | KEGG | `KEGG:05224` | Breast cancer | 2.294e-03 | 3/5 | 148 |
| 76 | GO:BP | `GO:0036294` | cellular response to decreased oxygen levels | 2.364e-03 | 3/5 | 143 |
| 77 | KEGG | `KEGG:05226` | Gastric cancer | 2.388e-03 | 3/5 | 150 |
| 78 | KEGG | `KEGG:04218` | Cellular senescence | 2.686e-03 | 3/5 | 156 |
| 79 | KEGG | `KEGG:05160` | Hepatitis C | 2.686e-03 | 3/5 | 156 |
| 80 | GO:BP | `GO:1900103` | positive regulation of endoplasmic reticulum unfolded protein response | 2.726e-03 | 2/5 | 13 |
| 81 | GO:BP | `GO:2000045` | regulation of G1/S transition of mitotic cell cycle | 2.730e-03 | 3/5 | 150 |
| 82 | GO:BP | `GO:0009411` | response to UV | 2.785e-03 | 3/5 | 151 |
| 83 | KEGG | `KEGG:04110` | Cell cycle | 2.790e-03 | 3/5 | 158 |
| 84 | KEGG | `KEGG:05161` | Hepatitis B | 3.062e-03 | 3/5 | 163 |
| 85 | GO:BP | `GO:0071453` | cellular response to oxygen levels | 3.253e-03 | 3/5 | 159 |
| 86 | KEGG | `KEGG:05225` | Hepatocellular carcinoma | 3.412e-03 | 3/5 | 169 |
| 87 | GO:BP | `GO:0070243` | regulation of thymocyte apoptotic process | 3.668e-03 | 2/5 | 15 |
| 88 | GO:BP | `GO:0070234` | positive regulation of T cell apoptotic process | 3.668e-03 | 2/5 | 15 |
| 89 | GO:BP | `GO:0033554` | cellular response to stress | 4.155e-03 | 5/5 | 1856 |
| 90 | GO:BP | `GO:0090399` | replicative senescence | 4.192e-03 | 2/5 | 16 |
| 91 | GO:BP | `GO:1903894` | regulation of IRE1-mediated unfolded protein response | 4.192e-03 | 2/5 | 16 |
| 92 | GO:BP | `GO:0031571` | mitotic G1 DNA damage checkpoint signaling | 4.192e-03 | 2/5 | 16 |
| 93 | GO:BP | `GO:1902806` | regulation of cell cycle G1/S phase transition | 4.340e-03 | 3/5 | 175 |
| 94 | GO:BP | `GO:0048771` | tissue remodeling | 4.567e-03 | 3/5 | 178 |
| 95 | GO:BP | `GO:0006915` | apoptotic process | 4.648e-03 | 5/5 | 1898 |
| 96 | GO:BP | `GO:0044819` | mitotic G1/S transition checkpoint signaling | 4.751e-03 | 2/5 | 17 |
| 97 | KEGG | `KEGG:05167` | Kaposi sarcoma-associated herpesvirus infection | 5.230e-03 | 3/5 | 195 |
| 98 | GO:BP | `GO:0012501` | programmed cell death | 5.431e-03 | 5/5 | 1958 |
| 99 | GO:BP | `GO:0008219` | cell death | 5.487e-03 | 5/5 | 1962 |
| 100 | GO:BP | `GO:0042770` | signal transduction in response to DNA damage | 5.733e-03 | 3/5 | 192 |
| 101 | GO:BP | `GO:0009651` | response to salt stress | 5.972e-03 | 2/5 | 19 |
| 102 | GO:BP | `GO:2000269` | regulation of fibroblast apoptotic process | 5.972e-03 | 2/5 | 19 |
| 103 | KEGG | `KEGG:05205` | Proteoglycans in cancer | 5.983e-03 | 3/5 | 204 |
| 104 | KEGG | `KEGG:04215` | Apoptosis - multiple species | 6.358e-03 | 2/5 | 32 |
| 105 | GO:BP | `GO:0031334` | positive regulation of protein-containing complex assembly | 6.877e-03 | 3/5 | 204 |
| 106 | KEGG | `KEGG:05166` | Human T-cell leukemia virus 1 infection | 7.491e-03 | 3/5 | 220 |
| 107 | GO:BP | `GO:0000082` | G1/S transition of mitotic cell cycle | 7.718e-03 | 3/5 | 212 |
| 108 | GO:BP | `GO:0036498` | IRE1-mediated unfolded protein response | 8.065e-03 | 2/5 | 22 |
| 109 | GO:BP | `GO:0044346` | fibroblast apoptotic process | 1.047e-02 | 2/5 | 25 |
| 110 | KEGG | `KEGG:05131` | Shigellosis | 1.082e-02 | 3/5 | 249 |
| 111 | GO:BP | `GO:0044843` | cell cycle G1/S phase transition | 1.106e-02 | 3/5 | 239 |
| 112 | GO:BP | `GO:0043523` | regulation of neuron apoptotic process | 1.119e-02 | 3/5 | 240 |
| 113 | GO:BP | `GO:0008104` | intracellular protein localization | 1.507e-02 | 5/5 | 2401 |
| 114 | GO:BP | `GO:2000279` | negative regulation of DNA biosynthetic process | 1.518e-02 | 2/5 | 30 |
| 115 | GO:BP | `GO:0034976` | response to endoplasmic reticulum stress | 1.664e-02 | 3/5 | 274 |
| 116 | GO:BP | `GO:1902253` | regulation of intrinsic apoptotic signaling pathway by p53 class mediator | 1.730e-02 | 2/5 | 32 |
| 117 | GO:BP | `GO:0001666` | response to hypoxia | 1.738e-02 | 3/5 | 278 |
| 118 | GO:BP | `GO:0042113` | B cell activation | 1.892e-02 | 3/5 | 286 |
| 119 | GO:BP | `GO:0036293` | response to decreased oxygen levels | 1.972e-02 | 3/5 | 290 |
| 120 | KEGG | `KEGG:05016` | Huntington disease | 2.012e-02 | 3/5 | 307 |
| 121 | GO:BP | `GO:0051402` | neuron apoptotic process | 2.034e-02 | 3/5 | 293 |
| 122 | GO:BP | `GO:0046677` | response to antibiotic | 2.075e-02 | 2/5 | 35 |
| 123 | GO:BP | `GO:0048147` | negative regulation of fibroblast proliferation | 2.075e-02 | 2/5 | 35 |
| 124 | GO:BP | `GO:0046651` | lymphocyte proliferation | 2.075e-02 | 3/5 | 295 |
| 125 | GO:BP | `GO:1900101` | regulation of endoplasmic reticulum unfolded protein response | 2.197e-02 | 2/5 | 36 |
| 126 | GO:BP | `GO:0008340` | determination of adult lifespan | 2.197e-02 | 2/5 | 36 |
| 127 | GO:BP | `GO:0032943` | mononuclear cell proliferation | 2.226e-02 | 3/5 | 302 |
| 128 | KEGG | `KEGG:05206` | MicroRNAs in cancer | 2.338e-02 | 3/5 | 323 |
| 129 | GO:BP | `GO:0070482` | response to oxygen levels | 2.573e-02 | 3/5 | 317 |
| 130 | GO:BP | `GO:0034504` | protein localization to nucleus | 2.622e-02 | 3/5 | 319 |
| 131 | GO:BP | `GO:0009416` | response to light stimulus | 2.622e-02 | 3/5 | 319 |
| 132 | GO:BP | `GO:0051726` | regulation of cell cycle | 2.657e-02 | 4/5 | 1088 |
| 133 | GO:BP | `GO:0043516` | regulation of DNA damage response, signal transduction by p53 class mediator | 2.719e-02 | 2/5 | 40 |
| 134 | GO:BP | `GO:1905898` | positive regulation of response to endoplasmic reticulum stress | 2.719e-02 | 2/5 | 40 |
| 135 | GO:BP | `GO:1901990` | regulation of mitotic cell cycle phase transition | 2.823e-02 | 3/5 | 327 |
| 136 | GO:BP | `GO:0070232` | regulation of T cell apoptotic process | 3.000e-02 | 2/5 | 42 |
| 137 | GO:BP | `GO:0035794` | positive regulation of mitochondrial membrane permeability | 3.000e-02 | 2/5 | 42 |
| 138 | GO:BP | `GO:0072359` | circulatory system development | 3.141e-02 | 4/5 | 1135 |
| 139 | GO:BP | `GO:0070661` | leukocyte proliferation | 3.144e-02 | 3/5 | 339 |
| 140 | KEGG | `KEGG:04151` | PI3K-Akt signaling pathway | 3.167e-02 | 3/5 | 358 |
| 141 | GO:BP | `GO:1902108` | regulation of mitochondrial membrane permeability involved in apoptotic process | 3.296e-02 | 2/5 | 44 |
| 142 | GO:BP | `GO:0001974` | blood vessel remodeling | 3.449e-02 | 2/5 | 45 |
| 143 | GO:BP | `GO:1905710` | positive regulation of membrane permeability | 3.605e-02 | 2/5 | 46 |
| 144 | GO:BP | `GO:0044092` | negative regulation of molecular function | 3.607e-02 | 3/5 | 355 |
| 145 | GO:BP | `GO:0033036` | macromolecule localization | 3.720e-02 | 5/5 | 2876 |
| 146 | GO:BP | `GO:0035556` | intracellular signal transduction | 4.318e-02 | 5/5 | 2963 |
| 147 | GO:BP | `GO:0097300` | programmed necrotic cell death | 4.616e-02 | 2/5 | 52 |
| 148 | GO:BP | `GO:0046902` | regulation of mitochondrial membrane permeability | 4.797e-02 | 2/5 | 53 |

## 输入基因

- TP53
- BAX
- CDKN1A
- MDM2
- BBC3
- PUMA

## 方法说明与免责声明

- 富集统计由 g:Profiler 计算，GenePath 只负责提交、存储与展示，不重新实现统计方法。
- p 值、Term 大小等字段按数据源返回值原样记录，可用于复现对比。
- 输入哈希用于判定两次提交是否为同一基因集，与顺序和大小写无关。
- 本报告不构成生物学结论，显著条目仍需结合文献与实验验证。
