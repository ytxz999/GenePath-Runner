# GenePath 分析报告 · DNA 损伤应答 — 验收运行

## 运行摘要

| 字段 | 值 |
|---|---|
| 运行 ID | `run_5028502f1ddc` |
| 状态 | 已完成 |
| 物种 | Homo sapiens (`hsapiens`) |
| 输入基因数 | 6 |
| 显著条目 | 111 |
| 提交时间 | 2026-10-30 21:15:11 +0800 |
| 完成时间 | 2026-10-30 21:15:14 +0800 |
| 耗时 | 2.7 s |
| 数据源版本 | e114_eg62_p19_9dc92ac8 |
| 输入哈希 (sha256) | `bab8f9850e06f38345c4dd9cab525f4d4fb5b637a3b48efd34251dd3bce015ff` |

## 运行参数

- 显著性阈值：0.05
- 多重检验校正：g_SCS
- 背景基因集：annotated
- 注释来源：GO:BP, KEGG

## 富集结果（按 p 值升序）

| # | 来源 | Term | 名称 | p 值 | 命中/查询 | Term 大小 |
|---|---|---|---|---|---|---|
| 1 | GO:BP | `GO:0071479` | cellular response to ionizing radiation | 9.410e-13 | 6/6 | 70 |
| 2 | GO:BP | `GO:0071480` | cellular response to gamma radiation | 9.890e-12 | 5/6 | 26 |
| 3 | GO:BP | `GO:0010212` | response to ionizing radiation | 5.391e-11 | 6/6 | 135 |
| 4 | GO:BP | `GO:0071478` | cellular response to radiation | 2.813e-10 | 6/6 | 177 |
| 5 | GO:BP | `GO:0010332` | response to gamma radiation | 3.182e-10 | 5/6 | 50 |
| 6 | GO:BP | `GO:0042770` | signal transduction in response to DNA damage | 4.615e-10 | 6/6 | 192 |
| 7 | GO:BP | `GO:0071214` | cellular response to abiotic stimulus | 1.299e-08 | 6/6 | 333 |
| 8 | GO:BP | `GO:0104004` | cellular response to environmental stimulus | 1.299e-08 | 6/6 | 333 |
| 9 | GO:BP | `GO:0000077` | DNA damage checkpoint signaling | 2.299e-08 | 5/6 | 115 |
| 10 | GO:BP | `GO:0031570` | DNA integrity checkpoint signaling | 3.372e-08 | 5/6 | 124 |
| 11 | GO:BP | `GO:1901987` | regulation of cell cycle phase transition | 6.257e-08 | 6/6 | 432 |
| 12 | GO:BP | `GO:0009314` | response to radiation | 6.257e-08 | 6/6 | 432 |
| 13 | GO:BP | `GO:0080135` | regulation of cellular response to stress | 2.028e-07 | 6/6 | 525 |
| 14 | GO:BP | `GO:0044770` | cell cycle phase transition | 2.247e-07 | 6/6 | 534 |
| 15 | GO:BP | `GO:0000075` | cell cycle checkpoint signaling | 2.625e-07 | 5/6 | 186 |
| 16 | GO:BP | `GO:1901988` | negative regulation of cell cycle phase transition | 1.142e-06 | 5/6 | 249 |
| 17 | GO:BP | `GO:0010564` | regulation of cell cycle process | 1.453e-06 | 6/6 | 728 |
| 18 | GO:BP | `GO:0044773` | mitotic DNA damage checkpoint signaling | 1.525e-06 | 4/6 | 71 |
| 19 | GO:BP | `GO:1903047` | mitotic cell cycle process | 1.697e-06 | 6/6 | 747 |
| 20 | GO:BP | `GO:0044774` | mitotic DNA integrity checkpoint signaling | 1.907e-06 | 4/6 | 75 |
| 21 | GO:BP | `GO:0010948` | negative regulation of cell cycle process | 2.456e-06 | 5/6 | 290 |
| 22 | KEGG | `KEGG:01524` | Platinum drug resistance | 3.585e-06 | 4/6 | 74 |
| 23 | KEGG | `KEGG:04115` | p53 signaling pathway | 3.786e-06 | 4/6 | 75 |
| 24 | GO:BP | `GO:0097193` | intrinsic apoptotic signaling pathway | 3.902e-06 | 5/6 | 318 |
| 25 | GO:BP | `GO:0006302` | double-strand break repair | 4.154e-06 | 5/6 | 322 |
| 26 | GO:BP | `GO:0000278` | mitotic cell cycle | 4.970e-06 | 6/6 | 893 |
| 27 | GO:BP | `GO:0090399` | replicative senescence | 6.166e-06 | 3/6 | 16 |
| 28 | GO:BP | `GO:0006974` | DNA damage response | 6.305e-06 | 6/6 | 929 |
| 29 | GO:BP | `GO:0008630` | intrinsic apoptotic signaling pathway in response to DNA damage | 8.077e-06 | 4/6 | 107 |
| 30 | GO:BP | `GO:0045786` | negative regulation of cell cycle | 8.802e-06 | 5/6 | 374 |
| 31 | GO:BP | `GO:1901796` | regulation of signal transduction by p53 class mediator | 9.717e-06 | 4/6 | 112 |
| 32 | GO:BP | `GO:0051726` | regulation of cell cycle | 1.631e-05 | 6/6 | 1088 |
| 33 | GO:BP | `GO:0044772` | mitotic cell cycle phase transition | 1.690e-05 | 5/6 | 426 |
| 34 | GO:BP | `GO:0009628` | response to abiotic stimulus | 1.819e-05 | 6/6 | 1108 |
| 35 | GO:BP | `GO:2000001` | regulation of DNA damage checkpoint | 1.949e-05 | 3/6 | 23 |
| 36 | GO:BP | `GO:0007093` | mitotic cell cycle checkpoint signaling | 2.193e-05 | 4/6 | 137 |
| 37 | GO:BP | `GO:1901701` | cellular response to oxygen-containing compound | 2.852e-05 | 6/6 | 1194 |
| 38 | GO:BP | `GO:0010165` | response to X-ray | 2.860e-05 | 3/6 | 26 |
| 39 | GO:BP | `GO:0007346` | regulation of mitotic cell cycle | 3.369e-05 | 5/6 | 489 |
| 40 | GO:BP | `GO:0044839` | cell cycle G2/M phase transition | 3.702e-05 | 4/6 | 156 |
| 41 | GO:BP | `GO:0022402` | cell cycle process | 4.540e-05 | 6/6 | 1290 |
| 42 | GO:BP | `GO:0072331` | signal transduction by p53 class mediator | 7.036e-05 | 4/6 | 183 |
| 43 | KEGG | `KEGG:04218` | Cellular senescence | 7.284e-05 | 4/6 | 156 |
| 44 | KEGG | `KEGG:04110` | Cell cycle | 7.666e-05 | 4/6 | 158 |
| 45 | GO:BP | `GO:0080134` | regulation of response to stress | 7.750e-05 | 6/6 | 1410 |
| 46 | KEGG | `KEGG:03440` | Homologous recombination | 9.675e-05 | 3/6 | 41 |
| 47 | GO:BP | `GO:0097190` | apoptotic signaling pathway | 1.034e-04 | 5/6 | 612 |
| 48 | GO:BP | `GO:0043516` | regulation of DNA damage response, signal transduction by p53 class mediator | 1.085e-04 | 3/6 | 40 |
| 49 | GO:BP | `GO:0006281` | DNA repair | 1.121e-04 | 5/6 | 622 |
| 50 | GO:BP | `GO:0045930` | negative regulation of mitotic cell cycle | 1.556e-04 | 4/6 | 223 |
| 51 | GO:BP | `GO:0072717` | cellular response to actinomycin D | 1.734e-04 | 2/6 | 3 |
| 52 | GO:BP | `GO:1901700` | response to oxygen-containing compound | 1.866e-04 | 6/6 | 1632 |
| 53 | GO:BP | `GO:1901976` | regulation of cell cycle checkpoint | 2.022e-04 | 3/6 | 49 |
| 54 | GO:BP | `GO:0007049` | cell cycle | 2.127e-04 | 6/6 | 1668 |
| 55 | GO:BP | `GO:0072716` | response to actinomycin D | 3.468e-04 | 2/6 | 4 |
| 56 | GO:BP | `GO:0033554` | cellular response to stress | 4.042e-04 | 6/6 | 1856 |
| 57 | GO:BP | `GO:0035825` | homologous recombination | 5.246e-04 | 3/6 | 67 |
| 58 | GO:BP | `GO:1902531` | regulation of intracellular signal transduction | 5.355e-04 | 6/6 | 1945 |
| 59 | GO:BP | `GO:0010833` | telomere maintenance via telomere lengthening | 6.528e-04 | 3/6 | 72 |
| 60 | GO:BP | `GO:0030330` | DNA damage response, signal transduction by p53 class mediator | 6.528e-04 | 3/6 | 72 |
| 61 | GO:BP | `GO:1901990` | regulation of mitotic cell cycle phase transition | 7.198e-04 | 4/6 | 327 |
| 62 | GO:BP | `GO:1903416` | response to glycoside | 8.667e-04 | 2/6 | 6 |
| 63 | GO:BP | `GO:0072332` | intrinsic apoptotic signaling pathway by p53 class mediator | 1.042e-03 | 3/6 | 84 |
| 64 | GO:BP | `GO:0070887` | cellular response to chemical stimulus | 1.119e-03 | 6/6 | 2199 |
| 65 | GO:BP | `GO:0006259` | DNA metabolic process | 1.181e-03 | 5/6 | 998 |
| 66 | KEGG | `KEGG:05206` | MicroRNAs in cancer | 1.324e-03 | 4/6 | 323 |
| 67 | GO:BP | `GO:0071236` | cellular response to antibiotic | 2.599e-03 | 2/6 | 10 |
| 68 | GO:BP | `GO:1902749` | regulation of cell cycle G2/M phase transition | 2.833e-03 | 3/6 | 117 |
| 69 | GO:BP | `GO:0051052` | regulation of DNA metabolic process | 3.462e-03 | 4/6 | 485 |
| 70 | GO:BP | `GO:0000086` | G2/M transition of mitotic cell cycle | 4.759e-03 | 3/6 | 139 |
| 71 | GO:BP | `GO:0009968` | negative regulation of signal transduction | 5.111e-03 | 5/6 | 1341 |
| 72 | GO:BP | `GO:0035556` | intracellular signal transduction | 6.711e-03 | 6/6 | 2963 |
| 73 | GO:BP | `GO:0051276` | chromosome organization | 6.804e-03 | 4/6 | 575 |
| 74 | GO:BP | `GO:0042981` | regulation of apoptotic process | 6.928e-03 | 5/6 | 1426 |
| 75 | GO:BP | `GO:0023057` | negative regulation of signaling | 7.498e-03 | 5/6 | 1449 |
| 76 | GO:BP | `GO:0010648` | negative regulation of cell communication | 7.498e-03 | 5/6 | 1449 |
| 77 | GO:BP | `GO:0009966` | regulation of signal transduction | 7.691e-03 | 6/6 | 3031 |
| 78 | GO:BP | `GO:0000723` | telomere maintenance | 7.822e-03 | 3/6 | 164 |
| 79 | GO:BP | `GO:0043067` | regulation of programmed cell death | 7.970e-03 | 5/6 | 1467 |
| 80 | GO:BP | `GO:1901991` | negative regulation of mitotic cell cycle phase transition | 9.182e-03 | 3/6 | 173 |
| 81 | KEGG | `KEGG:05202` | Transcriptional misregulation in cancer | 1.110e-02 | 3/6 | 198 |
| 82 | GO:BP | `GO:0000724` | double-strand break repair via homologous recombination | 1.159e-02 | 3/6 | 187 |
| 83 | GO:BP | `GO:0070242` | thymocyte apoptotic process | 1.211e-02 | 2/6 | 21 |
| 84 | GO:BP | `GO:0032200` | telomere organization | 1.235e-02 | 3/6 | 191 |
| 85 | GO:BP | `GO:0000725` | recombinational repair | 1.255e-02 | 3/6 | 192 |
| 86 | GO:BP | `GO:1901699` | cellular response to nitrogen compound | 1.292e-02 | 4/6 | 676 |
| 87 | GO:BP | `GO:1902532` | negative regulation of intracellular signal transduction | 1.330e-02 | 4/6 | 681 |
| 88 | KEGG | `KEGG:05166` | Human T-cell leukemia virus 1 infection | 1.516e-02 | 3/6 | 220 |
| 89 | GO:BP | `GO:0048585` | negative regulation of response to stimulus | 1.617e-02 | 5/6 | 1693 |
| 90 | KEGG | `KEGG:05219` | Bladder cancer | 1.618e-02 | 2/6 | 41 |
| 91 | GO:BP | `GO:0023051` | regulation of signaling | 1.742e-02 | 6/6 | 3473 |
| 92 | GO:BP | `GO:0010646` | regulation of cell communication | 1.763e-02 | 6/6 | 3480 |
| 93 | GO:BP | `GO:0006282` | regulation of DNA repair | 2.126e-02 | 3/6 | 229 |
| 94 | KEGG | `KEGG:05131` | Shigellosis | 2.185e-02 | 3/6 | 249 |
| 95 | GO:BP | `GO:1902115` | regulation of organelle assembly | 2.385e-02 | 3/6 | 238 |
| 96 | KEGG | `KEGG:03460` | Fanconi anemia pathway | 2.812e-02 | 2/6 | 54 |
| 97 | GO:BP | `GO:0006915` | apoptotic process | 2.841e-02 | 5/6 | 1898 |
| 98 | GO:BP | `GO:1902253` | regulation of intrinsic apoptotic signaling pathway by p53 class mediator | 2.856e-02 | 2/6 | 32 |
| 99 | GO:BP | `GO:0042221` | response to chemical | 3.300e-02 | 6/6 | 3863 |
| 100 | GO:BP | `GO:0012501` | programmed cell death | 3.312e-02 | 5/6 | 1958 |
| 101 | GO:BP | `GO:0008219` | cell death | 3.345e-02 | 5/6 | 1962 |
| 102 | GO:BP | `GO:0046677` | response to antibiotic | 3.425e-02 | 2/6 | 35 |
| 103 | GO:BP | `GO:0008340` | determination of adult lifespan | 3.626e-02 | 2/6 | 36 |
| 104 | GO:BP | `GO:0007095` | mitotic G2 DNA damage checkpoint signaling | 3.626e-02 | 2/6 | 36 |
| 105 | GO:BP | `GO:0019219` | regulation of nucleobase-containing compound metabolic process | 3.795e-02 | 6/6 | 3954 |
| 106 | GO:BP | `GO:0006950` | response to stress | 3.971e-02 | 6/6 | 3984 |
| 107 | GO:BP | `GO:0048583` | regulation of response to stimulus | 4.025e-02 | 6/6 | 3993 |
| 108 | GO:BP | `GO:0032205` | negative regulation of telomere maintenance | 4.263e-02 | 2/6 | 39 |
| 109 | GO:BP | `GO:2000378` | negative regulation of reactive oxygen species metabolic process | 4.263e-02 | 2/6 | 39 |
| 110 | GO:BP | `GO:0006260` | DNA replication | 4.758e-02 | 3/6 | 300 |
| 111 | GO:BP | `GO:1901698` | response to nitrogen compound | 4.762e-02 | 4/6 | 941 |

## 输入基因

- RAD51
- BRCA1
- ATM
- CHEK2
- TP53
- MDM2

## 方法说明与免责声明

- 富集统计由 g:Profiler 计算，GenePath 只负责提交、存储与展示，不重新实现统计方法。
- p 值、Term 大小等字段按数据源返回值原样记录，可用于复现对比。
- 输入哈希用于判定两次提交是否为同一基因集，与顺序和大小写无关。
- 本报告不构成生物学结论，显著条目仍需结合文献与实验验证。
