window.DEFAULT_SUBJECTS = [
  {
    id: 'calculus',
    name: '微积分（高等数学）',
    icon: '∫',
    color: '#4F46E5',
    desc: '极限连续、导数微分、不定/定积分、级数与微分方程',
    builtin: true
  },
  {
    id: 'discrete',
    name: '离散数学',
    icon: '🔢',
    color: '#7C3AED',
    desc: '数理逻辑、集合与关系、组合计数、图论与代数结构',
    builtin: true
  },
  {
    id: 'cs',
    name: '计算机与编程',
    icon: '💻',
    color: '#0284C7',
    desc: '数据结构、操作系统、计算机网络、数据库与代码基础',
    builtin: true
  },
  {
    id: 'english',
    name: '英语四六级/考研',
    icon: '📘',
    color: '#059669',
    desc: '高频词汇、语法结构、固定搭配与句型辨析',
    builtin: true
  }
];

window.DEFAULT_QUESTIONS = [
  // ==================== 1. 微积分（高等数学）(25题) ====================
  {
    id: 'calc_001',
    subjectId: 'calculus',
    type: 'single',
    stem: '求重要极限 lim(x→0) [sin(3x) / x] 的值是？',
    options: ['0', '1', '3', '1/3'],
    answer: [2],
    explanation: '利用第一重要极限 lim(u→0) (sin u / u) = 1：原式 = lim(x→0) 3 · [sin(3x) / (3x)] = 3 × 1 = 3。',
    tag: '重要极限',
    difficulty: 1
  },
  {
    id: 'calc_002',
    subjectId: 'calculus',
    type: 'single',
    stem: '求极限 lim(x→∞) (1 + 2/x)ˣ 的结果是？',
    options: ['1', 'e', 'e²', '2e'],
    answer: [2],
    explanation: '由第二重要极限 lim(t→∞) (1 + 1/t)ᵗ = e，令 t = x/2，则原式 = lim(t→∞) [(1 + 1/t)ᵗ]² = e²。',
    tag: '重要极限',
    difficulty: 1
  },
  {
    id: 'calc_003',
    subjectId: 'calculus',
    type: 'single',
    stem: '当 x → 0 时，与 1 - cos x 等价的无穷小是？',
    options: ['x²', '(1/2)x²', 'x', '(1/2)x'],
    answer: [1],
    explanation: '利用半角公式 1 - cos x = 2sin²(x/2) ~ 2(x/2)² = (1/2)x²，这是最常用的等价无穷小替换之一。',
    tag: '等价无穷小',
    difficulty: 1
  },
  {
    id: 'calc_004',
    subjectId: 'calculus',
    type: 'single',
    stem: '设函数 f(x) = x²·eˣ，则其一阶导数 f\'(x) 等于？',
    options: ['2x·eˣ', '(x² + 2x)·eˣ', '(x² - 2x)·eˣ', '(2x + 1)·eˣ'],
    answer: [1],
    explanation: '按乘积求导法则 (uv)\' = u\'v + uv\'：f\'(x) = 2x·eˣ + x²·eˣ = (x² + 2x)·eˣ。',
    tag: '导数计算',
    difficulty: 1
  },
  {
    id: 'calc_005',
    subjectId: 'calculus',
    type: 'single',
    stem: '设复合函数 y = ln(sin x)（0 < x < π），则导数 y\' 等于？',
    options: ['tan x', '1 / sin x', 'cot x', '-cot x'],
    answer: [2],
    explanation: '由链式求导法则：y\' = (1 / sin x) · (sin x)\' = cos x / sin x = cot x。',
    tag: '复合函数求导',
    difficulty: 1
  },
  {
    id: 'calc_006',
    subjectId: 'calculus',
    type: 'single',
    stem: '求极限 lim(x→0) [(eˣ - 1 - x) / x²] 的值是？',
    options: ['0', '1/2', '1', '2'],
    answer: [1],
    explanation: '该式为 0/0 型未定式。应用洛必达法则：lim(x→0) (eˣ - 1)/(2x) = lim(x→0) eˣ / 2 = 1/2（或直接用泰勒展开 eˣ = 1 + x + x²/2 + o(x²)）。',
    tag: '洛必达与泰勒',
    difficulty: 2
  },
  {
    id: 'calc_007',
    subjectId: 'calculus',
    type: 'single',
    stem: '不定积分 ∫ [1 / (1 + x²)] dx 的结果是？',
    options: ['arctan x + C', 'arcsin x + C', 'ln(1 + x²) + C', '1/(1 + x²)² + C'],
    answer: [0],
    explanation: '因为 (arctan x)\' = 1 / (1 + x²)，所以 ∫ [1 / (1 + x²)] dx = arctan x + C。',
    tag: '基本积分公式',
    difficulty: 1
  },
  {
    id: 'calc_008',
    subjectId: 'calculus',
    type: 'single',
    stem: '定积分 ∫[-1, 1] (x³ + cos x) dx 的值等于？',
    options: ['0', 'sin 1', '2 sin 1', '2 cos 1'],
    answer: [2],
    explanation: '在对称区间 [-1, 1] 上，x³ 是奇函数积分为 0；cos x 是偶函数，故原式 = 2∫[0, 1] cos x dx = 2[sin x]₀¹ = 2 sin 1。',
    tag: '定积分对称性',
    difficulty: 2
  },
  {
    id: 'calc_009',
    subjectId: 'calculus',
    type: 'single',
    stem: '定积分 ∫[0, π/2] sin x dx 的值等于？',
    options: ['0', '1', '2', 'π/2'],
    answer: [1],
    explanation: '由牛顿-莱布尼茨公式：∫[0, π/2] sin x dx = [-cos x]₀^(π/2) = -cos(π/2) - (-cos 0) = 0 + 1 = 1。',
    tag: '牛顿-莱布尼茨公式',
    difficulty: 1
  },
  {
    id: 'calc_010',
    subjectId: 'calculus',
    type: 'single',
    stem: '利用分部积分法求不定积分 ∫ x·eˣ dx，正确结果是？',
    options: ['(x + 1)eˣ + C', '(x - 1)eˣ + C', 'x·eˣ + C', '(x²/2)eˣ + C'],
    answer: [1],
    explanation: '令 u = x, dv = eˣ dx，则 du = dx, v = eˣ。原式 = x·eˣ - ∫ eˣ dx = x·eˣ - eˣ + C = (x - 1)eˣ + C。',
    tag: '分部积分法',
    difficulty: 2
  },
  {
    id: 'calc_011',
    subjectId: 'calculus',
    type: 'single',
    stem: '函数 f(x) = x³ - 3x 的极小值点是？',
    options: ['x = -1', 'x = 0', 'x = 1', 'x = 3'],
    answer: [2],
    explanation: '求导 f\'(x) = 3x² - 3 = 0 得驻点 x = -1 和 x = 1。二阶导 f\'\'(x) = 6x：f\'\'(1) = 6 > 0，故 x = 1 为极小值点（极小值为 -2）；x = -1 为极大值点。',
    tag: '导数与极值',
    difficulty: 1
  },
  {
    id: 'calc_012',
    subjectId: 'calculus',
    type: 'single',
    stem: '无穷限反常积分（广义积分）∫[1, +∞) (1 / xᵖ) dx 收敛的充分必要条件是？',
    options: ['p < 1', 'p ≤ 1', 'p > 1', 'p ≥ 1'],
    answer: [2],
    explanation: 'p = 1 时 ∫[1, +∞) (1/x) dx = [ln x]₁^(+∞) 发散；p ≠ 1 时原函数为 x^(1-p)/(1-p)，当且仅当 1 - p < 0 即 p > 1 时收敛。',
    tag: '反常积分',
    difficulty: 2
  },
  {
    id: 'calc_013',
    subjectId: 'calculus',
    type: 'single',
    stem: '设二元函数 z = x²y + y³，则对 y 的偏导数 ∂z/∂y 等于？',
    options: ['2xy', 'x² + 3y²', '2xy + 3y²', 'x² + y²'],
    answer: [1],
    explanation: '求 ∂z/∂y 时将 x 视为常数，对 y 求导得 ∂z/∂y = x²·1 + 3y² = x² + 3y²。',
    tag: '多元偏导数',
    difficulty: 1
  },
  {
    id: 'calc_014',
    subjectId: 'calculus',
    type: 'single',
    stem: '一阶可分离变量微分方程 y\' = 2xy 的通解为（C 为任意常数）？',
    options: ['y = C·e^(x²)', 'y = e^(x²) + C', 'y = C·x²', 'y = C·e^(2x)'],
    answer: [0],
    explanation: '分离变量：dy/y = 2x dx（y ≠ 0），两边积分得 ln|y| = x² + C₁，即 y = C·e^(x²)（包含 y = 0 特解）。',
    tag: '常微分方程',
    difficulty: 2
  },
  {
    id: 'calc_015',
    subjectId: 'calculus',
    type: 'single',
    stem: '函数 f(x) = eˣ 在 x = 0 处的麦克劳林（Maclaurin）展开式到二阶项为？',
    options: ['1 + x + x²/2 + o(x²)', '1 - x + x²/2 + o(x²)', '1 + x + x² + o(x²)', 'x + x²/2 + o(x²)'],
    answer: [0],
    explanation: 'eˣ 的各阶导数在 x = 0 处均为 1，由泰勒公式 f(x) = ∑ [f⁽ⁿ⁾(0)/n!]xⁿ = 1 + x + x²/2! + … = 1 + x + x²/2 + o(x²)。',
    tag: '泰勒展开',
    difficulty: 2
  },
  {
    id: 'calc_016',
    subjectId: 'calculus',
    type: 'multiple',
    stem: '当 x → 0 时，以下哪些函数与 x 是等价无穷小？',
    options: ['sin x', 'tan x', 'ln(1 + x)', '1 - cos x'],
    answer: [0, 1, 2],
    explanation: '当 x → 0 时，sin x ~ x、tan x ~ x、ln(1 + x) ~ x；而 1 - cos x ~ (1/2)x²，是 x 的高阶无穷小。',
    tag: '等价无穷小',
    difficulty: 1
  },
  {
    id: 'calc_017',
    subjectId: 'calculus',
    type: 'multiple',
    stem: '对于一元函数 y = f(x) 在点 x₀ 处的性质，下列哪些结论是正确的？',
    options: [
      '若 f(x) 在 x₀ 处可导，则必在 x₀ 处连续',
      '一元函数在 x₀ 处可导与可微是完全等价的',
      '若 f(x) 在 x₀ 处连续，则必在 x₀ 处可导',
      '若 f(x) 在 x₀ 处左导数与右导数均存在且相等，则 f(x) 在 x₀ 处可导'
    ],
    answer: [0, 1, 3],
    explanation: '一元函数中“可导 ⇔ 可微 ⇒ 连续”，且可导充要条件是左右导数存在并相等；但连续不一定可导（如 |x| 在 x = 0 处）。',
    tag: '连续与可导',
    difficulty: 2
  },
  {
    id: 'calc_018',
    subjectId: 'calculus',
    type: 'multiple',
    stem: '下列常数项无穷级数中，哪些是收敛的？',
    options: [
      '∑(n=1→∞) 1/n²',
      '∑(n=1→∞) (1/2)ⁿ',
      '∑(n=1→∞) [(-1)ⁿ⁻¹ / n]',
      '∑(n=1→∞) 1/n'
    ],
    answer: [0, 1, 2],
    explanation: '∑1/n² 是 p = 2 > 1 的 p-级数收敛；∑(1/2)ⁿ 是公比 |q| < 1 的等比级数收敛；∑(-1)ⁿ⁻¹/n 满足莱布尼茨判别法（条件收敛）；调和级数 ∑1/n 发散。',
    tag: '无穷级数敛散性',
    difficulty: 2
  },
  {
    id: 'calc_019',
    subjectId: 'calculus',
    type: 'multiple',
    stem: '若函数 f(x) 在闭区间 [a, b] 上连续，则以下哪些定理结论必然成立？',
    options: [
      'f(x) 在 [a, b] 上必定有界',
      'f(x) 在 [a, b] 上必定能取到最大值和最小值',
      '若 f(a)·f(b) < 0，则在 (a, b) 内至少存在一点 ξ 使 f(ξ) = 0',
      'f(x) 在开区间 (a, b) 内必定处处可导'
    ],
    answer: [0, 1, 2],
    explanation: '有界性定理、最值定理、零点存在定理均是闭区间上连续函数的经典性质；但连续不能保证可导。',
    tag: '闭区间连续性质',
    difficulty: 2
  },
  {
    id: 'calc_020',
    subjectId: 'calculus',
    type: 'multiple',
    stem: '关于洛必达法则（L\'Hôpital\'s Rule）的使用，以下哪些说法正确？',
    options: [
      '适用于 0/0 型和 ∞/∞ 型未定式极限',
      '每使用一次之前都必须确认新分式仍为未定式',
      '若求导后极限不存在且非无穷大，不能断定原极限不存在',
      '对任何分式极限都可以直接上下分别求导'
    ],
    answer: [0, 1, 2],
    explanation: '洛必达法则只能用于 0/0 或 ∞/∞ 未定式；若分子分母求导后出现震荡（如 lim(x→∞) (x+sin x)/x 求导得 1+cos x 极限不存在，但原极限为 1），应改用其他方法。',
    tag: '洛必达法则',
    difficulty: 2
  },
  {
    id: 'calc_021',
    subjectId: 'calculus',
    type: 'judge',
    stem: '判断正误：函数 f(x) = |x| 在 x = 0 处连续，但在 x = 0 处不可导。',
    options: ['正确', '错误'],
    answer: [0],
    explanation: '正确。在 x = 0 处左右极限均为 0 等于 f(0)，故连续；但左导数为 -1、右导数为 +1，二者不相等，故不可导。',
    tag: '连续与可导',
    difficulty: 1
  },
  {
    id: 'calc_022',
    subjectId: 'calculus',
    type: 'judge',
    stem: '判断正误：若可导函数 f(x) 在点 x₀ 处满足 f\'(x₀) = 0，则 x₀ 一定是 f(x) 的极值点。',
    options: ['正确', '错误'],
    answer: [1],
    explanation: '错误。f\'(x₀) = 0 只是可导函数取极值的必要条件而非充分条件。反例：f(x) = x³ 在 x = 0 处 f\'(0) = 0，但 x = 0 是拐点而非极值点。',
    tag: '极值判别',
    difficulty: 1
  },
  {
    id: 'calc_023',
    subjectId: 'calculus',
    type: 'judge',
    stem: '判断正误：若无穷级数 ∑ aₙ 的通项满足 lim(n→∞) aₙ = 0，则该级数一定收敛。',
    options: ['正确', '错误'],
    answer: [1],
    explanation: '错误。通项趋于 0 只是级数收敛的必要条件而非充分条件。经典反例是调和级数 ∑(1/n)，通项 1/n → 0 但级数发散。',
    tag: '级数收敛必要条件',
    difficulty: 1
  },
  {
    id: 'calc_024',
    subjectId: 'calculus',
    type: 'judge',
    stem: '判断正误：若连续函数 f(x) 在对称区间 [-a, a] 上是奇函数，则定积分 ∫[-a, a] f(x) dx = 0。',
    options: ['正确', '错误'],
    answer: [0],
    explanation: '正确。奇函数图像关于原点对称，正负半轴积分相互抵消，因此在对称区间 [-a, a] 上的定积分必为 0。',
    tag: '定积分性质',
    difficulty: 1
  },
  {
    id: 'calc_025',
    subjectId: 'calculus',
    type: 'judge',
    stem: '判断正误：若 f(t) 在区间上连续，则变上限积分函数 F(x) = ∫[a, x] f(t) dt 的导数满足 F\'(x) = f(x)。',
    options: ['正确', '错误'],
    answer: [0],
    explanation: '正确。这就是微积分基本定理（原函数存在定理），它揭示了微分与积分互为逆运算的核心联系。',
    tag: '微积分基本定理',
    difficulty: 1
  },

  // ==================== 2. 离散数学 (25题) ====================
  {
    id: 'dm_001',
    subjectId: 'discrete',
    type: 'single',
    stem: '在命题逻辑中，蕴含式 p → q 仅在以下哪种真值指派下为假（F）？',
    options: ['p 为假，q 为假', 'p 为真，q 为假', 'p 为假，q 为真', 'p 为真，q 为真'],
    answer: [1],
    explanation: '蕴含式 p → q 的真值规则是“前真后假才为假”，其余三种情况（包括前提 p 为假时）均为真。',
    tag: '命题逻辑',
    difficulty: 1
  },
  {
    id: 'dm_002',
    subjectId: 'discrete',
    type: 'single',
    stem: '根据德·摩根律（De Morgan\'s Laws），命题公式 ¬(p ∨ q) 逻辑等价于？',
    options: ['¬p ∧ ¬q', '¬p ∨ ¬q', 'p ∧ ¬q', '¬(p ∧ q)'],
    answer: [0],
    explanation: '德·摩根律：¬(p ∨ q) ⇔ ¬p ∧ ¬q，以及 ¬(p ∧ q) ⇔ ¬p ∨ ¬q。',
    tag: '逻辑等值演算',
    difficulty: 1
  },
  {
    id: 'dm_003',
    subjectId: 'discrete',
    type: 'single',
    stem: '与命题公式 p → q 逻辑等价的逆否命题是？',
    options: ['q → p', '¬p → ¬q', '¬q → ¬p', 'p ∧ ¬q'],
    answer: [2],
    explanation: '原命题 p → q 与其逆否命题 ¬q → ¬p 恒逻辑等价；q → p 是逆命题，¬p → ¬q 是否命题，后两者一般不等价于原命题。',
    tag: '逆否命题',
    difficulty: 1
  },
  {
    id: 'dm_004',
    subjectId: 'discrete',
    type: 'single',
    stem: '设有限集合 A = {1, 2, 3}，则 A 的幂集 P(A) 中共有多少个元素？',
    options: ['3', '6', '8', '9'],
    answer: [2],
    explanation: '若 |A| = n，则幂集 P(A)（所有子集构成的集合）的元素个数为 |P(A)| = 2ⁿ。当 n = 3 时，2³ = 8。',
    tag: '集合与幂集',
    difficulty: 1
  },
  {
    id: 'dm_005',
    subjectId: 'discrete',
    type: 'single',
    stem: '设有限集合 |A| = 3，|B| = 4，则从 A 到 B 的不同函数（映射）总共有多少个？',
    options: ['12', '24', '64', '81'],
    answer: [2],
    explanation: 'A 中每个元素都有 |B| = 4 种独立的函数值选择，因此总函数个数为 |B|^|A| = 4³ = 64。',
    tag: '函数与组合计数',
    difficulty: 2
  },
  {
    id: 'dm_006',
    subjectId: 'discrete',
    type: 'single',
    stem: '在谓词逻辑中，量词否定公式 ¬(∀x P(x)) 逻辑等价于？',
    options: ['∀x ¬P(x)', '∃x ¬P(x)', '¬∃x P(x)', '∃x P(x)'],
    answer: [1],
    explanation: '量词否定等值式：“并非所有 x 都满足 P(x)”等价于“至少存在一个 x 不满足 P(x)”，即 ¬(∀x P(x)) ⇔ ∃x ¬P(x)。',
    tag: '谓词逻辑',
    difficulty: 1
  },
  {
    id: 'dm_007',
    subjectId: 'discrete',
    type: 'single',
    stem: '根据图论中的握手定理（Handshaking Lemma），任意无向图中所有顶点的度数之和等于边数 e 的多少倍？',
    options: ['1 倍', '2 倍', '3 倍', '取决于顶点个数'],
    answer: [1],
    explanation: '每条无向边连接两个端点，对总度数之和贡献 2，因此 ∑ deg(v) = 2e。',
    tag: '图论基础',
    difficulty: 1
  },
  {
    id: 'dm_008',
    subjectId: 'discrete',
    type: 'single',
    stem: '一棵包含 n 个顶点（n ≥ 1）的无向树，其边的数量必然等于？',
    options: ['n', 'n - 1', 'n + 1', '2n - 1'],
    answer: [1],
    explanation: '树是连通且无回路的无向图，n 个顶点的树恰好有 n - 1 条边。',
    tag: '树与图论',
    difficulty: 1
  },
  {
    id: 'dm_009',
    subjectId: 'discrete',
    type: 'single',
    stem: '一个连通无向图 G 存在欧拉回路（Eulerian Circuit，一笔画回到起点）的充分必要条件是？',
    options: [
      'G 中所有顶点的度数都是偶数',
      'G 中恰好有两个顶点的度数是奇数',
      'G 中所有顶点的度数都大于等于 2',
      'G 是一个平面图'
    ],
    answer: [0],
    explanation: '连通无向图存在欧拉回路 ⇔ 所有顶点度数均为偶数；存在开欧拉通路（不回到起点）⇔ 恰有 2 个奇数度顶点。',
    tag: '欧拉图',
    difficulty: 1
  },
  {
    id: 'dm_010',
    subjectId: 'discrete',
    type: 'single',
    stem: '已知一个连通平面图有 v = 6 个顶点、e = 9 条边，由欧拉公式 v - e + f = 2 可知，该平面图共有多少个面（含外部无限面）？',
    options: ['4', '5', '6', '7'],
    answer: [1],
    explanation: '代入连通平面图欧拉公式：f = 2 - v + e = 2 - 6 + 9 = 5 个面。',
    tag: '平面图与欧拉公式',
    difficulty: 2
  },
  {
    id: 'dm_011',
    subjectId: 'discrete',
    type: 'single',
    stem: '一副去除大小王的扑克牌有 4 种花色（黑桃、红桃、梅花、方块）。根据鸽巢原理，至少抽取多少张牌才能保证一定有至少 3 张牌花色相同？',
    options: ['5 张', '8 张', '9 张', '13 张'],
    answer: [2],
    explanation: '最坏情况下每种花色各抽到 2 张共 4 × 2 = 8 张，此时再抽 1 张（共 9 张）必然使某种花色达到 3 张，即 4×(3-1) + 1 = 9。',
    tag: '鸽巢原理',
    difficulty: 1
  },
  {
    id: 'dm_012',
    subjectId: 'discrete',
    type: 'single',
    stem: '非空集合 A 上的二元关系 R 被称为“等价关系”，当且仅当 R 同时具备哪三个性质？',
    options: [
      '自反性、对称性、传递性',
      '自反性、反对称性、传递性',
      '反自反性、对称性、传递性',
      '对称性、反对称性、传递性'
    ],
    answer: [0],
    explanation: '等价关系要求自反、对称、传递（如整数模 n 同余关系），它能将集合 A 划分为若干互不相交的等价类。',
    tag: '二元关系',
    difficulty: 1
  },
  {
    id: 'dm_013',
    subjectId: 'discrete',
    type: 'single',
    stem: '非空集合 A 上的二元关系 R 被称为“偏序关系”（Partial Order，如 ≤ 或整除 |），当且仅当 R 满足？',
    options: [
      '自反性、对称性、传递性',
      '自反性、反对称性、传递性',
      '反自反性、反对称性、传递性',
      '自反性、对称性、非传递性'
    ],
    answer: [1],
    explanation: '偏序关系满足自反性、反对称性和传递性，常用哈斯图（Hasse Diagram）表示。',
    tag: '偏序关系',
    difficulty: 1
  },
  {
    id: 'dm_014',
    subjectId: 'discrete',
    type: 'single',
    stem: '根据三集合的容斥原理，|A ∪ B ∪ C| 的正确计算公式是？',
    options: [
      '|A| + |B| + |C| - |A∩B| - |A∩C| - |B∩C| + |A∩B∩C|',
      '|A| + |B| + |C| - |A∩B| - |A∩C| - |B∩C| - |A∩B∩C|',
      '|A| + |B| + |C| + |A∩B| + |A∩C| + |B∩C| - |A∩B∩C|',
      '|A| + |B| + |C| - |A∩B∩C|'
    ],
    answer: [0],
    explanation: '容斥原理遵循“奇加偶减”规律：加上单个集合大小，减去两两交集大小，最后补回三者公共交集 |A∩B∩C|。',
    tag: '容斥原理',
    difficulty: 1
  },
  {
    id: 'dm_015',
    subjectId: 'discrete',
    type: 'single',
    stem: '在模 6 加法群 (Z₆, +₆) 中（Z₆ = {0, 1, 2, 3, 4, 5}），元素 2 的逆元是？',
    options: ['0', '2', '4', '5'],
    answer: [2],
    explanation: '模 6 加法群的单位元是 0，满足 (2 + x) mod 6 = 0 的元素是 x = 4，因此 2 的逆元是 4。',
    tag: '代数结构与群',
    difficulty: 2
  },
  {
    id: 'dm_016',
    subjectId: 'discrete',
    type: 'multiple',
    stem: '下列命题公式中，哪些是永真式（重言式，Tautology）？',
    options: [
      'p ∨ ¬p',
      '(p ∧ (p → q)) → q',
      '(p → q) ↔ (¬p ∨ q)',
      'p ∧ ¬p'
    ],
    answer: [0, 1, 2],
    explanation: 'p ∨ ¬p（排中律）、(p ∧ (p → q)) → q（假言推理规则）和 (p → q) ↔ (¬p ∨ q)（蕴含等值式）均为重言式；p ∧ ¬p 是矛盾式（永假式）。',
    tag: '重言式判别',
    difficulty: 2
  },
  {
    id: 'dm_017',
    subjectId: 'discrete',
    type: 'multiple',
    stem: '设 T 是有 n 个顶点的无向图，以下哪些条件是“T 是一棵树”的等价刻画？',
    options: [
      'T 连通且不含任何回路',
      'T 无回路且恰好有 n - 1 条边',
      'T 连通且恰好有 n - 1 条边',
      'T 中任意两个不同顶点之间存在唯一一条简单路径'
    ],
    answer: [0, 1, 2, 3],
    explanation: '以上四条均是无向树的经典充要等价定义：连通、无圈、边数为 n - 1 这三个条件中满足任意两条即可推得第三条。',
    tag: '树的等价定义',
    difficulty: 2
  },
  {
    id: 'dm_018',
    subjectId: 'discrete',
    type: 'multiple',
    stem: '若映射 f: A → B 是一个双射（Bijection，一一对应），则以下哪些结论必然成立？',
    options: [
      'f 是单射（不同元素映射到不同的像）',
      'f 是满射（B 中每个元素都有原像）',
      'f 一定存在逆映射 f⁻¹: B → A',
      'A 和 B 必须都是有限集合'
    ],
    answer: [0, 1, 2],
    explanation: '双射 = 单射 + 满射，且当且仅当 f 为双射时存在逆函数 f⁻¹；无穷集合之间同样可以建立双射（如自然数集与偶数集）。',
    tag: '映射与双射',
    difficulty: 2
  },
  {
    id: 'dm_019',
    subjectId: 'discrete',
    type: 'multiple',
    stem: '根据库拉托夫斯基定理（Kuratowski\'s Theorem），以下哪些图属于非平面图？',
    options: ['完全图 K₅', '完全二分图 K₃,₃', '完全图 K₄', '完全二分图 K₂,₃'],
    answer: [0, 1],
    explanation: 'K₅ 和 K₃,₃ 是两个最基本的非平面图（任何非平面图必含与 K₅ 或 K₃,₃ 同胚的子图）。K₄ 和 K₂,₃ 均可无交叉画在平面上，是平面图。',
    tag: '平面图判定',
    difficulty: 2
  },
  {
    id: 'dm_020',
    subjectId: 'discrete',
    type: 'multiple',
    stem: '在代数系统中，非空集合 G 配上二元运算 * 构成一个“群”（Group），必须满足下列哪些公理？',
    options: [
      '封闭性与结合律',
      '存在单位元（幺元）e',
      'G 中每个元素都存在逆元',
      '二元运算 * 必须满足交换律'
    ],
    answer: [0, 1, 2],
    explanation: '群的四条基本要求是封闭性、结合律、有单位元、处处有逆元。满足交换律的群称为阿贝尔群（交换群），并非一般群的必需条件（如矩阵乘法群不交换）。',
    tag: '群的定义',
    difficulty: 2
  },
  {
    id: 'dm_021',
    subjectId: 'discrete',
    type: 'judge',
    stem: '判断正误：在任意无向图中，度数为奇数的顶点个数必定是偶数。',
    options: ['正确', '错误'],
    answer: [0],
    explanation: '正确。由握手定理 ∑ deg(v) = 2e（偶数），减去所有偶数度顶点之和后，奇数度顶点度数之和必为偶数，故奇数度顶点个数必为偶数。',
    tag: '握手定理推论',
    difficulty: 1
  },
  {
    id: 'dm_022',
    subjectId: 'discrete',
    type: 'judge',
    stem: '判断正误：若非空集合 A 上的二元关系 R 同时满足对称性和传递性，则 R 一定自动满足自反性。',
    options: ['正确', '错误'],
    answer: [1],
    explanation: '错误。经典误区！若存在孤立元素 a 与任何元素都不具关系 R（例如空关系 R = ∅），则无法由 (a,b)∈R 推出 (a,a)∈R，故不满足自反性。',
    tag: '关系性质辨析',
    difficulty: 2
  },
  {
    id: 'dm_023',
    subjectId: 'discrete',
    type: 'judge',
    stem: '判断正误：具有 n 个顶点的完全无向图 Kₙ 共有 n(n - 1) / 2 条边。',
    options: ['正确', '错误'],
    answer: [0],
    explanation: '正确。Kₙ 中每对不同顶点之间恰有一条无向边，边数为组合数 C(n, 2) = n(n - 1) / 2。',
    tag: '完全图',
    difficulty: 1
  },
  {
    id: 'dm_024',
    subjectId: 'discrete',
    type: 'judge',
    stem: '判断正误：任何存在欧拉回路的连通图，一定也存在哈密顿回路。',
    options: ['正确', '错误'],
    answer: [1],
    explanation: '错误。两者无蕴含关系。反例：两个三角形共用一个顶点的“沙漏图”所有顶点度数为 2 或 4，存在欧拉回路；但公共顶点为割点，不存在经过所有顶点恰一次的哈密顿回路。',
    tag: '欧拉图与哈密顿图',
    difficulty: 2
  },
  {
    id: 'dm_025',
    subjectId: 'discrete',
    type: 'judge',
    stem: '判断正误：空集 ∅ 是任意集合的子集（∅ ⊆ A），且 ∅ ∈ {∅} 也是成立的。',
    options: ['正确', '错误'],
    answer: [0],
    explanation: '正确。空集是任何集合的子集；而集合 {∅} 是一个包含唯一元素 ∅ 的单元素集合，因此 ∅ ∈ {∅} 成立。',
    tag: '集合基础',
    difficulty: 1
  },

  // ==================== 3. 计算机与编程 (20题) ====================
  {
    id: 'cs_001',
    subjectId: 'cs',
    type: 'single',
    stem: '在一个长度为 n 的有序顺序表中进行二分查找，最坏情况下的时间复杂度是？',
    options: ['O(1)', 'O(log n)', 'O(n)', 'O(n log n)'],
    answer: [1],
    explanation: '二分查找每次将搜索区间缩小一半，最多需要比较 ⌊log₂n⌋ + 1 次，因此最坏时间复杂度为 O(log n)。',
    tag: '数据结构与算法',
    difficulty: 1
  },
  {
    id: 'cs_002',
    subjectId: 'cs',
    type: 'single',
    stem: 'TCP 协议建立连接时的“三次握手”中，客户端最后发送给服务端的报文段包含哪个标志位？',
    options: ['SYN=1, ACK=0', 'SYN=1, ACK=1', 'SYN=0, ACK=1', 'FIN=1, ACK=1'],
    answer: [2],
    explanation: '第一次握手：客户端发 SYN=1；第二次握手：服务端回 SYN=1, ACK=1；第三次握手：客户端回复确认报文 ACK=1（SYN=0）。',
    tag: '计算机网络',
    difficulty: 1
  },
  {
    id: 'cs_003',
    subjectId: 'cs',
    type: 'single',
    stem: '下列排序算法中，属于“稳定排序”且最坏时间复杂度为 O(n log n) 的是？',
    options: ['快速排序', '堆排序', '归并排序', '希尔排序'],
    answer: [2],
    explanation: '归并排序的时间复杂度在最好、平均、最坏情况下均为 O(n log n)，且合并时相同元素保持原有相对次序，是稳定排序。快速排序最坏为 O(n²) 且不稳定；堆排序和希尔排序不稳定。',
    tag: '排序算法',
    difficulty: 2
  },
  {
    id: 'cs_004',
    subjectId: 'cs',
    type: 'single',
    stem: '在关系型数据库中，ACID 特性中的 "I" 代表什么？',
    options: ['完整性 (Integrity)', '隔离性 (Isolation)', '索引化 (Indexing)', '独立性 (Independence)'],
    answer: [1],
    explanation: '数据库事务的 ACID 分别是：Atomicity（原子性）、Consistency（一致性）、Isolation（隔离性）、Durability（持久性）。',
    tag: '数据库原理',
    difficulty: 1
  },
  {
    id: 'cs_005',
    subjectId: 'cs',
    type: 'single',
    stem: 'HTTP 状态码 403 Forbidden 表示什么含义？',
    options: ['请求的资源不存在', '未进行身份认证', '服务器理解请求但拒绝执行（无权限）', '服务器内部发生错误'],
    answer: [2],
    explanation: '403 Forbidden 表示服务器已理解请求，但客户端没有访问该资源的权限。401 为未认证，404 为未找到，500 为服务器内部错误。',
    tag: 'Web 与 HTTP',
    difficulty: 1
  },
  {
    id: 'cs_006',
    subjectId: 'cs',
    type: 'single',
    stem: '在操作系统中，关于进程（Process）和线程（Thread）的区别，以下说法正确的是？',
    options: [
      '线程是资源分配的基本单位，进程是 CPU 调度的基本单位',
      '同一进程内的多个线程共享该进程的堆内存和文件描述符',
      '线程上下文切换的开销通常大于进程上下文切换',
      '不同进程默认直接共享彼此的虚拟地址空间'
    ],
    answer: [1],
    explanation: '进程是资源分配的基本单位，线程是 CPU 调度的基本单位；同一进程中的线程共享堆空间、代码段、全局变量和打开的文件等资源，但各自拥有独立的栈和寄存器上下文。',
    tag: '操作系统',
    difficulty: 2
  },
  {
    id: 'cs_007',
    subjectId: 'cs',
    type: 'single',
    stem: '一棵具有 100 个节点的完全二叉树，其叶子节点的数量是多少？',
    options: ['49', '50', '51', '52'],
    answer: [1],
    explanation: '对于节点总数为 n 的完全二叉树，叶子节点数为 ⌈n/2⌉。当 n=100 时，叶子节点数为 100 / 2 = 50。',
    tag: '树与二叉树',
    difficulty: 2
  },
  {
    id: 'cs_008',
    subjectId: 'cs',
    type: 'single',
    stem: '在 Python 中，执行代码 `a = [1, 2, 3]; b = a; b.append(4); print(len(a))` 的输出结果是？',
    options: ['3', '4', '报错 TypeError', 'None'],
    answer: [1],
    explanation: '列表在 Python 中是可变对象，`b = a` 仅复制引用而不创建新列表，因此通过 `b.append(4)` 修改后，`a` 也变为 `[1, 2, 3, 4]`，长度为 4。',
    tag: 'Python 基础',
    difficulty: 1
  },
  {
    id: 'cs_009',
    subjectId: 'cs',
    type: 'single',
    stem: 'MySQL InnoDB 存储引擎默认采用哪种数据结构作为主索引的底层实现？',
    options: ['哈希表', '红黑树', 'B+ 树', '跳表'],
    answer: [2],
    explanation: 'InnoDB 使用 B+ 树作为索引结构：非叶子节点只存索引键不存数据行，扇出更高、树高更矮，且叶子节点用双向链表相连，非常利于范围查询和磁盘 IO 优化。',
    tag: 'MySQL 索引',
    difficulty: 2
  },
  {
    id: 'cs_010',
    subjectId: 'cs',
    type: 'single',
    stem: '在 Git 中，若想查看当前工作区与暂存区（Stage）的修改状态，最常用的命令是？',
    options: ['git log', 'git status', 'git branch', 'git remote'],
    answer: [1],
    explanation: '`git status` 用于显示工作区和暂存区的文件状态（已修改、已暂存、未跟踪等）。',
    tag: '开发工具 Git',
    difficulty: 1
  },
  {
    id: 'cs_011',
    subjectId: 'cs',
    type: 'single',
    stem: '在计算机网络 OSI 七层模型中，路由器（Router）主要工作在哪一层？',
    options: ['物理层', '数据链路层', '网络层', '传输层'],
    answer: [2],
    explanation: '路由器依据 IP 地址进行路由选择与数据包转发，工作在网络层（第 3 层）；交换机主要工作在数据链路层（第 2 层）。',
    tag: '计算机网络',
    difficulty: 1
  },
  {
    id: 'cs_012',
    subjectId: 'cs',
    type: 'single',
    stem: '以下关于 SQL 中 `WHERE` 和 `HAVING` 子句的区别，说法正确的是？',
    options: [
      'WHERE 可以使用聚合函数如 COUNT()，HAVING 不能',
      'WHERE 在分组（GROUP BY）前过滤行，HAVING 在分组后过滤组',
      'HAVING 必须和 ORDER BY 一起使用',
      'WHERE 和 HAVING 在任何情况下都可以互相替换'
    ],
    answer: [1],
    explanation: 'WHERE 在 GROUP BY 之前对原始记录行进行筛选，不能直接包含聚合函数；HAVING 在 GROUP BY 之后对分组结果进行筛选，常配合聚合函数使用。',
    tag: 'SQL 查询',
    difficulty: 2
  },
  {
    id: 'cs_013',
    subjectId: 'cs',
    type: 'single',
    stem: '使用栈（Stack）将中缀表达式转换为后缀表达式时，栈的核心特性是？',
    options: ['先进先出 (FIFO)', '后进先出 (LIFO)', '随机存取', '按优先级出队'],
    answer: [1],
    explanation: '栈（Stack）遵循后进先出（Last In, First Out）原则；队列（Queue）才遵循先进先出（FIFO）。',
    tag: '数据结构',
    difficulty: 1
  },
  {
    id: 'cs_014',
    subjectId: 'cs',
    type: 'multiple',
    stem: '产生操作系统“死锁”（Deadlock）的四个必要条件包括以下哪些？',
    options: ['互斥条件', '请求与保持条件', '不可剥夺条件', '循环等待条件'],
    answer: [0, 1, 2, 3],
    explanation: '死锁的四个必要条件缺一不可：互斥（Mutual Exclusion）、请求与保持（Hold and Wait）、不可剥夺（No Preemption）、循环等待（Circular Wait）。',
    tag: '操作系统',
    difficulty: 2
  },
  {
    id: 'cs_015',
    subjectId: 'cs',
    type: 'multiple',
    stem: '以下哪些协议属于应用层协议？',
    options: ['HTTP / HTTPS', 'DNS', 'SMTP', 'ARP'],
    answer: [0, 1, 2],
    explanation: 'HTTP/HTTPS、DNS、SMTP 均属于 TCP/IP 应用层协议；ARP（地址解析协议）工作在网络层与数据链路层之间，用于将 IP 解析为 MAC 地址。',
    tag: '网络协议',
    difficulty: 2
  },
  {
    id: 'cs_016',
    subjectId: 'cs',
    type: 'multiple',
    stem: '在面向对象编程（OOP）中，通常被称为“三大基本特征”的是？',
    options: ['封装 (Encapsulation)', '继承 (Inheritance)', '多态 (Polymorphism)', '递归 (Recursion)'],
    answer: [0, 1, 2],
    explanation: '面向对象编程的三大核心特征是封装、继承和多态。递归是一种算法/函数调用技术，并非 OOP 特征。',
    tag: '程序设计基础',
    difficulty: 1
  },
  {
    id: 'cs_017',
    subjectId: 'cs',
    type: 'judge',
    stem: '判断正误：HTTPS 协议是在 HTTP 与 TCP 之间加入了 SSL/TLS 安全层，用于实现加密传输与身份认证。',
    options: ['正确', '错误'],
    answer: [0],
    explanation: '正确。HTTPS 通过 TLS/SSL 对通信内容加密、校验完整性并通过数字证书验证服务端身份。',
    tag: '网络安全',
    difficulty: 1
  },
  {
    id: 'cs_018',
    subjectId: 'cs',
    type: 'judge',
    stem: '判断正误：在 Java 中，`String` 类是可变的，对字符串进行拼接操作会直接修改原对象内存。',
    options: ['正确', '错误'],
    answer: [1],
    explanation: '错误。Java 中 `String` 是不可变对象（immutable），每次拼接都会创建新对象；频繁拼接应使用 `StringBuilder` 或 `StringBuffer`。',
    tag: 'Java 基础',
    difficulty: 1
  },
  {
    id: 'cs_019',
    subjectId: 'cs',
    type: 'judge',
    stem: '判断正误：单向链表在已知目标节点前驱指针的情况下，插入或删除节点的时间复杂度是 O(1)。',
    options: ['正确', '错误'],
    answer: [0],
    explanation: '正确。只需修改相邻节点的指针指向即可完成插入或删除，无需移动后续元素，时间复杂度为 O(1)。',
    tag: '数据结构',
    difficulty: 1
  },
  {
    id: 'cs_020',
    subjectId: 'cs',
    type: 'judge',
    stem: '判断正误：UDP 是面向连接的可靠传输协议，保证数据包按序到达且不丢失。',
    options: ['正确', '错误'],
    answer: [1],
    explanation: '错误。UDP 是无连接、尽最大努力交付的不可靠协议，开销小、延迟低；面向连接的可靠传输协议是 TCP。',
    tag: '计算机网络',
    difficulty: 1
  },

  // ==================== 4. 英语四六级/考研 (20题) ====================
  {
    id: 'en_001',
    subjectId: 'english',
    type: 'single',
    stem: 'The company decided to ______ its expansion plan due to the unexpected economic downturn.',
    options: ['postpone', 'persuade', 'preserve', 'pretend'],
    answer: [0],
    explanation: 'postpone 意为“推迟、延期”，符合“因意外经济下滑而决定推迟扩张计划”的语境。persuade（劝说）、preserve（保护）、pretend（假装）均不合句意。',
    tag: '高频动词',
    difficulty: 1
  },
  {
    id: 'en_002',
    subjectId: 'english',
    type: 'single',
    stem: 'Not until he left his hometown ______ how much he missed his family.',
    options: ['did he realize', 'he realized', 'had he realized', 'he did realize'],
    answer: [0],
    explanation: 'Not until 置于句首时，主句需要部分倒装（助动词提前）。主句与从句动作同时发生于过去，故用 did he realize。',
    tag: '倒装句',
    difficulty: 2
  },
  {
    id: 'en_003',
    subjectId: 'english',
    type: 'single',
    stem: 'She is very ______ to criticism and often gets upset even when advice is well-intentioned.',
    options: ['sensible', 'sensitive', 'sensory', 'sentimental'],
    answer: [1],
    explanation: 'be sensitive to 表示“对……敏感”。sensible 意为“明智的、合理的”，sensory 意为“感官的”，sentimental 意为“多愁善感的”。',
    tag: '形近词辨析',
    difficulty: 1
  },
  {
    id: 'en_004',
    subjectId: 'english',
    type: 'single',
    stem: 'It is essential that every student ______ the safety instructions before entering the lab.',
    options: ['reads', 'read', 'reading', 'to read'],
    answer: [1],
    explanation: '在 It is essential/important/necessary that... 句型中，that 从句用虚拟语气，谓语用 (should) + 动词原形，故填 read。',
    tag: '虚拟语气',
    difficulty: 2
  },
  {
    id: 'en_005',
    subjectId: 'english',
    type: 'single',
    stem: 'The research findings ______ our earlier hypothesis about sleep and memory consolidation.',
    options: ['contradict', 'contribute', 'concentrate', 'consist'],
    answer: [0],
    explanation: 'contradict 意为“与……相矛盾、反驳”，可直接接宾语。contribute、concentrate、consist 均为不及物动词，需分别搭配 to、on、of。',
    tag: '词汇与及物性',
    difficulty: 2
  },
  {
    id: 'en_006',
    subjectId: 'english',
    type: 'single',
    stem: '______ from the top of the mountain, the whole city looks like a miniature model.',
    options: ['Seeing', 'Seen', 'To see', 'Having seen'],
    answer: [1],
    explanation: '主句主语 the whole city 与动词 see 之间是被动关系（被看），因此使用过去分词 Seen 作状语。',
    tag: '非谓语动词',
    difficulty: 1
  },
  {
    id: 'en_007',
    subjectId: 'english',
    type: 'single',
    stem: 'By the time we arrived at the station, the express train ______ for ten minutes.',
    options: ['had left', 'has left', 'had been away', 'was leaving'],
    answer: [2],
    explanation: 'for ten minutes 表示一段时间，需与延续性动词连用；leave 是瞬间动词，不能与时间段连用，应转换为 be away，且发生在过去的过去，故用 had been away。',
    tag: '时态与延续性',
    difficulty: 3
  },
  {
    id: 'en_008',
    subjectId: 'english',
    type: 'single',
    stem: 'In order to stay competitive, traditional retailers must ______ to changing consumer habits.',
    options: ['adopt', 'adapt', 'adept', 'adorn'],
    answer: [1],
    explanation: 'adapt to 意为“适应……”。adopt 意为“采纳、收养”，adept 是形容词“熟练的”，adorn 意为“装饰”。',
    tag: '高频易混词',
    difficulty: 1
  },
  {
    id: 'en_009',
    subjectId: 'english',
    type: 'single',
    stem: 'The new policy will have a ______ impact on renewable energy investment over the next decade.',
    options: ['profound', 'superficial', 'trivial', 'fragile'],
    answer: [0],
    explanation: 'profound impact 意为“深远的影响”。superficial（肤浅的）、trivial（微不足道的）、fragile（脆弱的）不符合语境。',
    tag: '核心形容词',
    difficulty: 2
  },
  {
    id: 'en_010',
    subjectId: 'english',
    type: 'single',
    stem: 'Hardly had the speaker finished his sentence ______ the audience burst into applause.',
    options: ['than', 'when', 'while', 'as'],
    answer: [1],
    explanation: '固定句型 hardly... when... 与 scarcely... when... 均表示“一……就……”，而 no sooner 才与 than 搭配。',
    tag: '固定句型',
    difficulty: 2
  },
  {
    id: 'en_011',
    subjectId: 'english',
    type: 'single',
    stem: 'The museum has ______ a remarkable collection of ancient ceramics over the past fifty years.',
    options: ['accumulated', 'accelerated', 'accommodated', 'accompanied'],
    answer: [0],
    explanation: 'accumulate 意为“积累、收集”。accelerate（加速）、accommodate（容纳、适应）、accompany（陪伴）均不符。',
    tag: '高频动词',
    difficulty: 2
  },
  {
    id: 'en_012',
    subjectId: 'english',
    type: 'single',
    stem: 'He insisted on going ahead with the climb ______ the severe weather warning.',
    options: ['despite', 'although', 'even though', 'however'],
    answer: [0],
    explanation: '空格后 the severe weather warning 是名词短语，需用介词 despite（尽管）。although 和 even though 是连词，后需接完整从句。',
    tag: '介词与连词',
    difficulty: 1
  },
  {
    id: 'en_013',
    subjectId: 'english',
    type: 'single',
    stem: 'The witness gave a ______ account of what happened, leaving no room for doubt.',
    options: ['vague', 'vivid', 'vacant', 'valid'],
    answer: [1],
    explanation: 'vivid account 意为“生动的描述”。与 vague（模糊的）相对，是英语高频地道搭配。',
    tag: '固定搭配',
    difficulty: 2
  },
  {
    id: 'en_014',
    subjectId: 'english',
    type: 'multiple',
    stem: '以下哪些单词可以用作不可数名词（在常规泛指语义下）？',
    options: ['information', 'equipment', 'advice', 'suggestion'],
    answer: [0, 1, 2],
    explanation: 'information（信息）、equipment（设备）、advice（建议）均为常见不可数名词；而 suggestion（建议）是可数名词，可说 a suggestion 或 suggestions。',
    tag: '名词可数性',
    difficulty: 2
  },
  {
    id: 'en_015',
    subjectId: 'english',
    type: 'multiple',
    stem: '下列哪些动词后面通常接动名词（doing）作宾语，而不接不定式（to do）？',
    options: ['avoid', 'suggest', 'enjoy', 'afford'],
    answer: [0, 1, 2],
    explanation: 'avoid、suggest、enjoy 均习惯接动名词 doing 作宾语；afford 通常接不定式 afford to do sth.。',
    tag: '动词搭配',
    difficulty: 2
  },
  {
    id: 'en_016',
    subjectId: 'english',
    type: 'multiple',
    stem: '下列哪些表达可以表示“导致、引起”？',
    options: ['lead to', 'result in', 'give rise to', 'result from'],
    answer: [0, 1, 2],
    explanation: 'lead to、result in、give rise to 均表示“导致（后接结果）”；result from 表示“起因于（后接原因）”。',
    tag: '因果表达',
    difficulty: 1
  },
  {
    id: 'en_017',
    subjectId: 'english',
    type: 'judge',
    stem: '判断正误：在英语中，because 和 so 不能同时出现在同一个主从复合句中。',
    options: ['正确', '错误'],
    answer: [0],
    explanation: '正确。英语中 because（从属连词）和 so（并列连词）只能用其一，不可连用，类似 although 与 but 也不可连用。',
    tag: '基础语法',
    difficulty: 1
  },
  {
    id: 'en_018',
    subjectId: 'english',
    type: 'judge',
    stem: '判断正误：句子 "I look forward to hear from you soon." 的语法是完全正确的。',
    options: ['正确', '错误'],
    answer: [1],
    explanation: '错误。look forward to 中的 to 是介词，后面必须接名词或动名词，应改为 I look forward to hearing from you soon.。',
    tag: '介词to用法',
    difficulty: 1
  },
  {
    id: 'en_019',
    subjectId: 'english',
    type: 'judge',
    stem: '判断正误：在非限制性定语从句中（逗号后面），通常不能使用关系代词 that 引导。',
    options: ['正确', '错误'],
    answer: [0],
    explanation: '正确。非限制性定语从句中，指物应用 which，指人应用 who/whom，不能使用 that。',
    tag: '定语从句',
    difficulty: 1
  },
  {
    id: 'en_020',
    subjectId: 'english',
    type: 'judge',
    stem: '判断正误：单词 "literally" 在学术写作中通常表示“比喻地、夸张地”。',
    options: ['正确', '错误'],
    answer: [1],
    explanation: '错误。literally 的本义是“字面上地、确切地”，与其相对的“比喻地”是 figuratively。',
    tag: '词汇精确含义',
    difficulty: 2
  }
];
