/* 同框 · 静态数据层：参考站、结构示意、主题词库 */
window.DATA = (function () {

  const SITES = [
    {
      id: 'lineofaction', name: 'Line of Action', icon: '⏱', tone: 'pink',
      kinds: ['计时速写', '手脚专项'], free: '免费为主',
      url: 'https://line-of-action.com',
      desc: '分类最全的计时速写站，含简体中文、人体/手脚/表情/场景，还有课堂模式与每月挑战。',
      tags: ['中文', '手脚分类', '计时']
    },
    {
      id: 'posemaker', name: 'PoseMaker', icon: '✋', tone: 'mint',
      kinds: ['3D 摆姿', '手部专项'], free: '完全免费',
      url: 'https://posemaker.org/zh',
      desc: '免注册的 3D 木人摆姿；手部编辑器能逐指调角度、16 种常用手势，还能上传照片复制手势。',
      tags: ['中文', '免注册', '练手神器']
    },
    {
      id: 'posemaniacs', name: 'Posemaniacs', icon: '◈', tone: 'lav',
      kinds: ['3D 摆姿', '计时速写'], free: '姿势库免费',
      url: 'https://posemaniacs.com/',
      desc: '日系 3D 肌肉人偶可 360° 旋转，含手部/面部专题与 30 秒速写，动态很有动漫感。',
      tags: ['中文', '日系', '可旋转']
    },
    {
      id: 'setpose', name: 'SetPose', icon: '♟', tone: 'blue',
      kinds: ['3D 摆姿'], free: '免费',
      url: 'https://setpose.com/',
      desc: '内置动漫女性模型与 342 个预设姿势，拖动肢体就能摆出二次元常见的站姿与互动。',
      tags: ['动漫模型', '预设多']
    },
    {
      id: 'posemyart', name: 'PoseMy.Art', icon: '☼', tone: 'amber',
      kinds: ['3D 摆姿', '手部专项'], free: '免费版可用',
      url: 'https://posemy.art/zh-hans/',
      desc: '支持 IK 拖动、灯光与镜头控制，有动漫模型和手部参考页；高级姿势库需订阅。',
      tags: ['中文', '动漫模型', '灯光']
    },
    {
      id: '3dposer', name: '3Dposer', icon: '⌘', tone: 'pink',
      kinds: ['3D 摆姿', '姿势库'], free: '姿势页免费',
      url: 'https://3dposer.com/zh-hans/poses',
      desc: '2200+ 个 3D 姿势按站/坐/战斗/舞蹈分类，免费账号可在姿势室调角度与灯光，作品可商用。',
      tags: ['中文', '2200+ 姿势', '角度自由']
    },
    {
      id: 'quickposes', name: 'Quickposes', icon: '⚡', tone: 'mint',
      kinds: ['计时速写', '姿势库'], free: '免费',
      url: 'https://quickposes.com/en/gestures/timed',
      desc: '打开即画的计时速写，含手、脚、手绘、照片分类和 20 张主题挑战；仅英文界面，图片限练习用。',
      tags: ['免登录', '主题挑战']
    },
    {
      id: 'justsketchme', name: 'JustSketchMe', icon: '✎', tone: 'lav',
      kinds: ['3D 摆姿'], free: '基础免费',
      url: 'https://justsketch.me/',
      desc: '浏览器手机都能用，免账号快速摆出特定视角、安排两人互动，适合临时缺参考时救急。',
      tags: ['免账号', '双人场景']
    },
    {
      id: 'mintgg', name: 'mint.gg 线稿底图', icon: '✿', tone: 'amber',
      kinds: ['二次元底图'], free: 'CC0 自由使用',
      url: 'https://mint.gg/drawing-bases',
      desc: '116 个动漫/Q 版人体线稿底图，CC0 授权，适合直接套着练比例和衣褶。',
      tags: ['CC0', '动漫线稿']
    },
    {
      id: 'sketchdaily', name: 'SketchDaily', icon: '▤', tone: 'blue',
      kinds: ['计时速写'], free: '免费',
      url: 'https://sketchdaily.net/',
      desc: '老牌速写参考站，可按穿着、性别、时长筛选，适合和 Line of Action 换着用保持新鲜感。',
      tags: ['老牌', '筛选细']
    }
  ];

  const SITE_KINDS = ['全部', '计时速写', '3D 摆姿', '手部专项', '二次元底图', '★ 收藏'];

  /* 结构速查卡：本地 SVG 示意，帮助理解结构而非替代照片参考 */
  const STRUCT_CARDS = [
    {
      id: 'dynamics', name: '动态线与重心', sub: '先抓一条线，再画人',
      intro: '动笔前先找「动态线」：从头顶顺着脊柱一路落到承重脚，是一条带弧度的 S 或 C 形曲线。肩线和髋线往往朝相反方向倾斜，身体才有动势。重心垂线落在支撑面内，人才站得住。',
      svg: `<svg viewBox="0 0 320 250" xmlns="http://www.w3.org/2000/svg">
        <defs><marker id="ar1" markerWidth="6" markerHeight="6" refX="5" refY="3" orient="auto"><path d="M0,0 L6,3 L0,6 Z" fill="#d96c87"/></marker></defs>
        <rect width="320" height="250" fill="#fcf9f6"/>
        <g stroke="#efe7e3" stroke-width="1"><path d="M0 50h320M0 100h320M0 150h320M0 200h320M64 0v250M128 0v250M192 0v250M256 0v250"/></g>
        <path d="M20 226h280" stroke="#b8a9ae" stroke-width="1.5"/>
        <g stroke="#5a4e54" stroke-width="2.4" fill="none" stroke-linecap="round" stroke-linejoin="round">
          <ellipse cx="148" cy="40" rx="14" ry="17" fill="#f7e8ec"/>
          <path d="M146 59 C142 82 148 108 156 134"/>
          <path d="M116 74 Q146 66 178 70"/>
          <path d="M128 137 Q152 145 174 140"/>
          <path d="M118 75 C102 92 92 104 76 92"/>
          <path d="M177 72 C196 88 206 108 218 116"/>
          <path d="M132 139 C126 168 124 198 120 224"/>
          <path d="M170 141 C190 160 204 176 228 182"/>
        </g>
        <path d="M148 22 C158 62 136 104 142 140 C146 172 126 200 120 226" fill="none" stroke="#d96c87" stroke-width="3" stroke-linecap="round"/>
        <path d="M152 96 L152 226" stroke="#8c7bc8" stroke-width="1.6" stroke-dasharray="5 4"/>
        <path d="M112 72 L182 67" stroke="#dfa159" stroke-width="2"/>
        <path d="M125 135 L178 143" stroke="#58a894" stroke-width="2"/>
        <circle cx="120" cy="226" r="4" fill="#d96c87"/>
        <g font-family="sans-serif" font-size="10" fill="#8b7d84">
          <text x="164" y="30" fill="#d96c87" font-weight="700">动态线</text>
          <text x="158" y="112" fill="#8c7bc8">重心垂线</text>
          <text x="186" y="66" fill="#b4772f">肩线</text>
          <text x="184" y="148" fill="#3e8a77">髋线</text>
          <text x="76" y="240">支撑脚</text>
        </g>
      </svg>`
    },
    {
      id: 'proportion', name: '头身比与体块', sub: '把人先拆成几何体',
      intro: '二次元常用 6～7 头身。先用胸腔（上宽下窄的梯形）和骨盆（倒梯形）定大形，再在关节处放小球连接四肢，比例和透视会稳很多，别一上来就勾皮肤轮廓。',
      svg: `<svg viewBox="0 0 320 250" xmlns="http://www.w3.org/2000/svg">
        <rect width="320" height="250" fill="#fcf9f6"/>
        <g font-family="sans-serif" font-size="9" fill="#ad9fa6">
          <rect x="28" y="20" width="26" height="32" fill="#fbe8ee"/><text x="36" y="40">1</text>
          <rect x="28" y="52" width="26" height="32" fill="#f7f1ec"/><text x="36" y="72">2</text>
          <rect x="28" y="84" width="26" height="32" fill="#fbe8ee"/><text x="36" y="104">3</text>
          <rect x="28" y="116" width="26" height="32" fill="#f7f1ec"/><text x="36" y="136">4</text>
          <rect x="28" y="148" width="26" height="32" fill="#fbe8ee"/><text x="36" y="168">5</text>
          <rect x="28" y="180" width="26" height="32" fill="#f7f1ec"/><text x="36" y="200">6</text>
          <rect x="28" y="212" width="26" height="16" fill="#fbe8ee"/><text x="33" y="224">6.5</text>
        </g>
        <path d="M60 20h4v208h-4" stroke="#d96c87" stroke-width="1.5"/>
        <g stroke="#5a4e54" stroke-width="2" fill="none" stroke-linecap="round">
          <circle cx="168" cy="36" r="16" fill="#fbe8ee"/>
          <path d="M168 52v14"/>
          <path d="M138 70 L198 70 L190 116 L146 116 Z" fill="#f0ecfa"/>
          <path d="M148 120 L188 120 L182 150 L154 150 Z" fill="#e7f5f0"/>
          <path d="M138 74 L112 114 L104 148"/>
          <path d="M198 74 L224 114 L232 148"/>
          <path d="M158 152 L152 194 L150 228"/>
          <path d="M178 152 L184 194 L186 228"/>
        </g>
        <g fill="#d96c87"><circle cx="138" cy="73" r="3.5"/><circle cx="198" cy="73" r="3.5"/><circle cx="112" cy="114" r="3.5"/><circle cx="224" cy="114" r="3.5"/><circle cx="158" cy="152" r="3.5"/><circle cx="178" cy="152" r="3.5"/><circle cx="152" cy="194" r="3.5"/><circle cx="184" cy="194" r="3.5"/></g>
        <g font-family="sans-serif" font-size="10" fill="#8b7d84">
          <text x="204" y="94" fill="#6f5eaf">胸腔体块</text>
          <text x="204" y="140" fill="#3e8a77">骨盆体块</text>
          <text x="206" y="196" fill="#d96c87">● 关节球</text>
        </g>
      </svg>`
    },
    {
      id: 'hand', name: '手部结构拆解', sub: '方块 + 三节指 + 拇指垫',
      intro: '手难画多半是难在手指的透视缩短与遮挡。先把手掌想成一块略斜的方体，拇指根部是一块肉垫，其余四指每根三节、越往指尖越短；先搭方块，再补曲线。',
      svg: `<svg viewBox="0 0 320 250" xmlns="http://www.w3.org/2000/svg">
        <rect width="320" height="250" fill="#fcf9f6"/>
        <g stroke="#5a4e54" stroke-width="2" fill="none" stroke-linecap="round" stroke-linejoin="round">
          <rect x="74" y="126" width="74" height="76" rx="12" fill="#fbe8ee"/>
          <ellipse cx="72" cy="166" rx="16" ry="21" transform="rotate(-18 72 166)" fill="#f9d7e1"/>
          <path d="M76 160 L48 128 L40 112" stroke-width="11" stroke="#f9d7e1"/>
          <rect x="80" y="82" width="16" height="46" rx="7" fill="#fff"/>
          <rect x="99" y="68" width="16" height="60" rx="7" fill="#fff"/>
          <rect x="118" y="76" width="15" height="52" rx="7" fill="#fff"/>
          <rect x="136" y="92" width="14" height="36" rx="7" fill="#fff"/>
        </g>
        <g stroke="#d96c87" stroke-width="1.6" stroke-dasharray="3 3">
          <path d="M80 112h16M99 100h16M118 106h15M136 116h14"/>
        </g>
        <g fill="#d96c87"><circle cx="88" cy="128" r="2.5"/><circle cx="107" cy="128" r="2.5"/><circle cx="125" cy="128" r="2.5"/><circle cx="143" cy="128" r="2.5"/></g>
        <path d="M55 212 Q105 224 160 208" stroke="#efe7e3" stroke-width="2" fill="none"/>
        <g stroke="#5a4e54" stroke-width="2" fill="none" stroke-linecap="round">
          <path d="M214 206 C208 178 212 150 224 136 C232 126 246 128 250 140 C256 132 268 134 270 146 C278 140 288 144 288 156 L286 206 Z" fill="#f7f1ec"/>
          <path d="M214 168 C232 156 250 160 266 154"/>
        </g>
        <g font-family="sans-serif" font-size="10" fill="#8b7d84">
          <text x="176" y="58" fill="#d96c87" font-weight="700">每指三节</text>
          <text x="16" y="108" fill="#bf5471">拇指肉垫</text>
          <text x="86" y="240">掌块 = 方体</text>
          <text x="212" y="228">放松手型</text>
        </g>
      </svg>`
    },
    {
      id: 'foot', name: '脚部与透视', sub: '足弓 + 楔形前掌',
      intro: '脚不是扁平的：侧面看有一条足弓，脚跟到前掌形成楔形；俯视看大趾最长、其余依次递减，趾尖连成一条斜弧。画交互姿势时先定脚的朝向，再定承重腿。',
      svg: `<svg viewBox="0 0 320 250" xmlns="http://www.w3.org/2000/svg">
        <rect width="320" height="250" fill="#fcf9f6"/>
        <g stroke="#5a4e54" stroke-width="2.2" fill="none" stroke-linecap="round" stroke-linejoin="round">
          <path d="M62 58 L110 58 L108 118 C130 132 178 142 204 154 C214 159 212 172 196 174 L72 174 C54 172 48 158 54 138 Z" fill="#fbe8ee"/>
          <path d="M62 174 Q112 142 168 162"/>
          <circle cx="86" cy="60" r="11" fill="#f0ecfa"/>
          <path d="M204 154 C220 152 226 160 218 168 C214 172 206 174 196 174"/>
        </g>
        <path d="M58 176 Q112 146 168 164" stroke="#d96c87" stroke-width="2" stroke-dasharray="4 3"/>
        <path d="M18 192h230" stroke="#b8a9ae" stroke-width="1.5"/>
        <g stroke="#5a4e54" stroke-width="2" fill="none" stroke-linecap="round">
          <path d="M56 224 C60 208 78 200 100 202 L124 204 C134 206 138 214 134 222 C128 230 96 234 74 232 C62 231 55 229 56 224 Z" fill="#e7f5f0"/>
          <circle cx="132" cy="212" r="5" fill="#fff"/>
          <circle cx="126" cy="222" r="4.3" fill="#fff"/>
          <circle cx="116" cy="229" r="4" fill="#fff"/>
          <circle cx="104" cy="233" r="3.6" fill="#fff"/>
          <circle cx="92" cy="234" r="3.2" fill="#fff"/>
        </g>
        <g font-family="sans-serif" font-size="10" fill="#8b7d84">
          <text x="14" y="44" fill="#8c7bc8">踝点</text>
          <text x="108" y="150" fill="#d96c87" font-weight="700">足弓</text>
          <text x="204" y="140">大趾</text>
          <text x="148" y="210" fill="#3e8a77">俯视：趾尖斜弧</text>
        </g>
      </svg>`
    },
    {
      id: 'duo', name: '双人互动构图', sub: '视线、距离与重心呼应',
      intro: '两个人同框时，先定「视线高度差」和「距离」：谁看谁、差半步还是贴肩，情绪就在其中。再找一个接触点（拉衣角、递东西、撑同一把伞），让两人的动态线互相呼应。',
      svg: `<svg viewBox="0 0 320 250" xmlns="http://www.w3.org/2000/svg">
        <defs><marker id="ar2" markerWidth="6" markerHeight="6" refX="5" refY="3" orient="auto"><path d="M0,0 L6,3 L0,6 Z" fill="#d96c87"/></marker></defs>
        <rect width="320" height="250" fill="#fcf9f6"/>
        <path d="M20 222h280" stroke="#b8a9ae" stroke-width="1.5"/>
        <g stroke="#5a4e54" stroke-width="2.3" fill="none" stroke-linecap="round" stroke-linejoin="round">
          <ellipse cx="88" cy="48" rx="14" ry="17" fill="#fbe8ee"/>
          <path d="M88 66 C86 94 92 118 94 142"/>
          <path d="M60 80 Q88 72 116 78"/>
          <path d="M76 144 Q94 149 112 142"/>
          <path d="M62 82 L48 122 L54 152"/>
          <path d="M114 80 L140 108 L152 118"/>
          <path d="M80 145 L74 186 L70 220"/>
          <path d="M108 143 L116 184 L120 220"/>
          <ellipse cx="222" cy="82" rx="13" ry="16" fill="#e7f5f0"/>
          <path d="M222 99 C218 122 224 146 226 164"/>
          <path d="M198 110 Q222 104 246 110"/>
          <path d="M210 166 Q226 170 242 164"/>
          <path d="M200 112 L182 142 L176 162"/>
          <path d="M244 112 L262 140 L266 162"/>
          <path d="M214 167 L210 194 L208 220"/>
          <path d="M238 165 L244 194 L246 220"/>
        </g>
        <path d="M144 114 Q170 108 182 138" stroke="#d96c87" stroke-width="2" stroke-dasharray="4 3" marker-end="url(#ar2)"/>
        <circle cx="152" cy="118" r="6" fill="none" stroke="#d96c87" stroke-width="2.5"/>
        <path d="M104 50 Q164 36 208 76" stroke="#8c7bc8" stroke-width="1.6" stroke-dasharray="4 4" marker-end="url(#ar2)"/>
        <path d="M130 222 L196 222" stroke="#dfa159" stroke-width="1.6" marker-start="url(#ar2)" marker-end="url(#ar2)"/>
        <g font-family="sans-serif" font-size="10" fill="#8b7d84">
          <text x="136" y="34" fill="#6f5eaf">视线高度差</text>
          <text x="156" y="104" fill="#d96c87" font-weight="700">接触点</text>
          <text x="142" y="240" fill="#b4772f">距离半步</text>
        </g>
      </svg>`
    }
  ];

  /* 主题词库：5 个维度，用户可以继续添加自己的词 */
  const THEME_DIMS = {
    '场景': ['圣诞欢聚', '雨夜街头', '天台黄昏', '空荡教室', '夏日祭典', '拥挤电车', '深夜便利店', '雪中车站', '旧书店', '海边栈道', '火锅店', '毕业典礼', '废墟花园', '图书馆窗边', '凌晨的厨房', '末班地铁'],
    '情绪': ['告别', '重逢', '克制的心动', '争吵后的沉默', '欲言又止', '窃喜', '释然', '紧张', '依恋', '不好意思', '雀跃', '赌气', '安心', '久别'],
    '关系': ['并肩', '背对而立', '一手牵一手放', '距离半步', '拥抱前一秒', '擦肩', '对视', '一方俯身', '互相依靠', '追逐', '递东西', '同撑一把伞', '一前一后上楼', '被拉住衣角'],
    '光线': ['暖黄灯光', '逆光', '霓虹反射', '雨雾漫射', '夕阳长影', '冷蓝月光', '窗边侧光', '烛光', '屏幕蓝光', '雪地反光', '顶光', '背影剪影'],
    '挑战': ['一人坐一人站', '夸张透视', '只画手与半身', '双人重心倾斜', '加一个道具', '背景极简', '仰视视角', '俯视视角', '不画脸靠姿态讲故事', '衣摆要有风', '一静一动']
  };

  /* 精选主题种子，含用户提到的例子 */
  const SEED_THEMES = [
    { title: '圣诞欢聚', hint: '暖黄灯光下递礼物前一秒，注意两人手臂交叠与礼物盒的透视。', dims: ['圣诞欢聚', '窃喜', '递东西', '暖黄灯光', '加一个道具'] },
    { title: '雨夜告别', hint: '同撑一把伞却背对而立，伞面倾斜和肩膀之间的距离比表情更会说故事。', dims: ['雨夜街头', '告别', '同撑一把伞', '雨雾漫射', '背对而立'] },
    { title: '末班车之后', hint: '空荡车厢里距离半步的对视，用顶光把疲惫和欲言又止压进影子。', dims: ['末班地铁', '欲言又止', '距离半步', '顶光', '不画脸靠姿态讲故事'] },
    { title: '天台没说完的话', hint: '逆光把两个人压成剪影，一人坐一人站，靠肩线和高度差撑住情绪。', dims: ['天台黄昏', '争吵后的沉默', '并肩', '逆光', '一人坐一人站'] },
    { title: '夏日祭典的回头', hint: '人群里一方回身伸手，衣摆带风，用动势拉出「差点错过」的紧张感。', dims: ['夏日祭典', '紧张', '被拉住衣角', '霓虹反射', '衣摆要有风'] },
    { title: '深夜便利店', hint: '并肩靠在货架旁，屏幕蓝光打在侧脸，小道具让互动更自然。', dims: ['深夜便利店', '安心', '并肩', '屏幕蓝光', '加一个道具'] },
    { title: '雪中重逢', hint: '雪地反光很亮，试着用冷蓝阴影和半步距离表现「想靠近又停住」。', dims: ['雪中车站', '重逢', '距离半步', '雪地反光', '一静一动'] },
    { title: '火锅店的小摩擦', hint: '一方俯身凑近、一方后仰躲开，热气与暖光把表情之外的动态放大。', dims: ['火锅店', '赌气', '一方俯身', '暖黄灯光', '夸张透视'] }
  ];

  const WEAK_TIPS = {
    '人体动态': '先用 Line of Action 刷 30 秒速写，只抓动态线不画细节；画前默念「肩线 vs 髋线」。',
    '手部': '去 PoseMaker 手部编辑器练「放松 / 指向 / 握持」三种手型，先画掌块再接三节手指。',
    '脚部': '用结构卡的足弓示意 + Quickposes 手脚分类，先定脚朝向再定承重腿。',
    '透视': '用 3Dposer 或 Posemaniacs 把同一姿势转到仰视、俯视各画一遍，比换十个姿势更有效。',
    '表情': 'Line of Action 的 Faces & Expression 分类做 1 分钟表情速写，重点练眉眼与嘴角联动。',
    '衣褶': '观察布料被拉扯的受力点（腋下、肘弯、腰部），先画主要拉力线再补小褶。',
    '构图': '双人同框先定视线高度差和距离，再用一条背景线把两人"框"在一起。',
    '上色': '先限制自己用 3 个色阶（亮/中/暗）铺大关系，别急着抠细节。'
  };

  return { SITES, SITE_KINDS, STRUCT_CARDS, THEME_DIMS, SEED_THEMES, WEAK_TIPS };
})();
