export const ERA_REALISM_EVENTS = [
  // 第 1–5 年 · indieLivehouse
  {
    id: "era1-rent-hike",
    pool: "life",
    title: "房租先我们一步出道",
    text: "房东说地铁通了，地下室也算地铁房，下月起每月多收四百。鼓手量了量，从站口走到排练室得十八分钟。房东说他算的是直线。",
    minMonth: 1,
    maxMonth: 60,
    once: true,
    weight: 1.5,
    choices: [
      {
        id: "era1-rent-hike-renew",
        label: "补齐一季差价，保住每晚的钥匙",
        hint: "多掏一千二，换来五个人都能到齐的整晚合练。",
        outcomes: [
          {
            id: "era1-rent-hike-renew-break",
            weight: 2,
            tone: "positive",
            title: "这回真是一起停的",
            text: "交完钱，鼓手把折叠床收起来腾地方。那段齐停练到第十七遍，五个人终于同时听见了楼上洗衣机脱水的声音。",
            effects: [
              { type: "funds", amount: -1200 },
              { type: "coreStat", stat: "musicianship", amount: 2 },
              { type: "bond", target: "drums", amount: 1 },
            ],
          },
          {
            id: "era1-rent-hike-renew-overtime",
            weight: 1,
            tone: "neutral",
            title: "钥匙配了五把",
            text: "大家还是轮流加班。好在最后一个人九点半赶到，也来得及把整套歌从头过一遍。房东收完差价，送了五个钥匙圈。",
            effects: [
              { type: "funds", amount: -1200 },
              { type: "coreStat", stat: "musicianship", amount: 1 },
            ],
          },
        ],
      },
      {
        id: "era1-rent-hike-share",
        label: "把周六晚分给隔壁乐队",
        hint: "分租能抵掉涨幅还有结余，往后得赶早班排练。",
        outcomes: [
          {
            id: "era1-rent-hike-share-breakfast",
            weight: 3,
            tone: "positive",
            title: "早饭桌上接了个暖场",
            text: "新室友交了头一季的钱，还介绍你们去给朋友的演出暖场。你们晨练结束去吃早饭，贝斯手趴在豆浆机旁边睡着了。",
            effects: [
              { type: "funds", amount: 600 },
              { type: "coreStat", stat: "socialContacts", amount: 4 },
              { type: "coreStat", stat: "energy", amount: -6 },
            ],
          },
          {
            id: "era1-rent-hike-share-clock",
            weight: 2,
            tone: "negative",
            title: "周六早八全勤奖",
            text: "一季算下来账上确实多了六百。连着三个周六，刚下夜班的贝斯手都得坐头班车来，还要替大家开门。",
            effects: [
              { type: "funds", amount: 600 },
              { type: "coreStat", stat: "energy", amount: -10 },
              { type: "bond", target: "bass", amount: -2 },
            ],
          },
        ],
      },
    ],
  },
  {
    id: "era1-exposure-fee",
    pool: "performance",
    title: "曝光能报销打车费吗",
    text: "主办把演出费那栏填成了“曝光置换”，还发来一张十万粉的后台截图。你问包不包车，半天等来一句“老师，海报上你们想排第几行？”",
    minMonth: 1,
    maxMonth: 60,
    once: true,
    weight: 1.5,
    choices: [
      {
        id: "era1-exposure-fee-poster",
        label: "要首行和现场直拍，车费自己掏",
        hint: "自掏路费换新听众，海报排第一也可能第一个开唱。",
        outcomes: [
          {
            id: "era1-exposure-fee-poster-clip",
            weight: 2,
            tone: "positive",
            title: "有人照着海报搜对了字",
            text: "直拍里正好收进第一排跟唱的声音。回程两辆车花了三百六，等红灯时你们数了数，新增关注够坐满一辆大巴。",
            effects: [
              { type: "coreStat", stat: "popularity", amount: 5 },
              { type: "funds", amount: -360 },
            ],
          },
          {
            id: "era1-exposure-fee-poster-doors",
            weight: 1,
            tone: "negative",
            title: "曝光给了检票员",
            text: "你们开唱时观众还在楼下换手环。检票的小哥倒是真喜欢，散场后拉着同事来关注。返程赶上溢价，五百没了。",
            effects: [
              { type: "coreStat", stat: "popularity", amount: 1 },
              { type: "funds", amount: -500 },
            ],
          },
        ],
      },
      {
        id: "era1-exposure-fee-bar",
        label: "推掉联演，接同晚的驻场替班",
        hint: "现钱落袋，三轮点歌下来，全队都得缓一缓。",
        outcomes: [
          {
            id: "era1-exposure-fee-bar-bill",
            weight: 3,
            tone: "neutral",
            title: "歌单夹在酒水单里",
            text: "三轮唱完，老板从点钞机上数了十二张给你。鼓手累得连收鼓都坐着，倒还记得把停车小票递给老板。",
            effects: [
              { type: "funds", amount: 1200 },
              { type: "coreStat", stat: "energy", amount: -9 },
            ],
          },
          {
            id: "era1-exposure-fee-bar-request",
            weight: 1,
            tone: "positive",
            title: "那桌客人也开店",
            text: "最后一轮唱到嗓子发毛，隔壁桌递来一张名片，问下周能不能去他们店里演原创。这回你先问了结账方式。",
            effects: [
              { type: "funds", amount: 1200 },
              { type: "coreStat", stat: "socialContacts", amount: 5 },
              { type: "coreStat", stat: "energy", amount: -10 },
            ],
          },
        ],
      },
    ],
  },
  {
    id: "era1-civil-service",
    pool: "life",
    title: "你们乐队有编制吗",
    text: "年夜饭吃到鱼肚子，二舅问你为什么不考公。你妈赶紧说你们今年演了十二场。二舅拿筷子在桌上点了点，说那正好，一个月只请一天假。",
    minMonth: 1,
    maxMonth: 60,
    once: true,
    weight: 1.5,
    choices: [
      {
        id: "era1-civil-service-gigs",
        label: "亮出报价单，请二舅介绍点活",
        hint: "亲戚能牵线收订金，队友得接受一份没商量过的亲情价。",
        outcomes: [
          {
            id: "era1-civil-service-gigs-banquet",
            weight: 2,
            tone: "positive",
            title: "二舅当晚就开了单",
            text: "表姐订了婚宴，顺手把你拉进酒店的演出群。订金到账，群里也传开了那张打对折的报价单。队友问这价是跟谁商量的。",
            effects: [
              { type: "funds", amount: 1200 },
              { type: "coreStat", stat: "socialContacts", amount: 4 },
              { type: "bond", target: "all", amount: -1 },
            ],
          },
          {
            id: "era1-civil-service-gigs-bus",
            weight: 1,
            tone: "negative",
            title: "全县都是自己人",
            text: "二舅收了五百订金，替你答应包音响、包主持，还包送两位老人回家。队友盯着清单问，咱们什么时候买的车？",
            effects: [
              { type: "funds", amount: 500 },
              { type: "bond", target: "all", amount: -2 },
            ],
          },
        ],
      },
      {
        id: "era1-civil-service-paper",
        label: "把二舅的话发进群，当道行测题",
        hint: "趁热把亲戚们的原话写进歌里，明早得顶着黑眼圈拜年。",
        outcomes: [
          {
            id: "era1-civil-service-paper-logic",
            weight: 2,
            tone: "positive",
            title: "请削弱二舅的论点",
            text: "四个队友一人出了一个选项，接得比抢红包还快。等你们把这场饭局写成一首问答歌，楼下已经有人在放开门炮了。",
            effects: [
              { type: "coreStat", stat: "creativity", amount: 2 },
              { type: "dropInspiration", rarity: "rare" },
              { type: "coreStat", stat: "energy", amount: -10 },
            ],
          },
          {
            id: "era1-civil-service-paper-table",
            weight: 1,
            tone: "neutral",
            title: "五桌年饭问的都一样",
            text: "大家把自家亲戚的原话按辈分排了排，刚好押韵。折腾到凌晨只写完一段主歌，明早还得挨家去给原作者拜年。",
            effects: [
              { type: "coreStat", stat: "creativity", amount: 1 },
              { type: "coreStat", stat: "energy", amount: -8 },
            ],
          },
        ],
      },
    ],
  },
  {
    id: "era1-first-review",
    pool: "publicOpinion",
    title: "这条长评谁也没买",
    text: "网易云评论区多了八百字，五个人挨个认领失败。第一个写长评的陌生人说，末班车上听到间奏里有人小声数拍，觉得这一天总算有人陪着过完了。",
    minMonth: 1,
    maxMonth: 60,
    once: true,
    weight: 1.5,
    choices: [
      {
        id: "era1-first-review-post",
        label: "征得同意，拿长评印一批海报",
        hint: "出一笔印刷钱，看看这段话能替你们带来多少新听众。",
        outcomes: [
          {
            id: "era1-first-review-post-stop",
            weight: 2,
            tone: "positive",
            title: "等车的人读完了八百字",
            text: "站牌旁的便利店肯让你们贴一张。有人端着关东煮读完，扫了码，又回头给同伴指那句数拍。加印的钱花得有点快。",
            effects: [
              { type: "funds", amount: -500 },
              { type: "coreStat", stat: "popularity", amount: 4 },
            ],
          },
          {
            id: "era1-first-review-post-fold",
            weight: 1,
            tone: "negative",
            title: "歌名折进了墙角",
            text: "八百字排得像视力表，店里留的墙面还差一截。好在有两个人拍了照，放大找到歌名。剩下九十张全堆在鼓包上。",
            effects: [
              { type: "funds", amount: -400 },
              { type: "coreStat", stat: "popularity", amount: 1 },
            ],
          },
        ],
      },
      {
        id: "era1-first-review-reply",
        label: "只回给那个人，录一版末班车伴奏",
        hint: "留着数拍声重新合一遍，队里能找回点默契，今晚要晚下班。",
        outcomes: [
          {
            id: "era1-first-review-reply-ride",
            weight: 2,
            tone: "positive",
            title: "下一站有人接着数",
            text: "你们熬夜录完，对方也回了一段车厢里的报站声。鼓手听出报站刚好接上第四拍，五个人又围到了一副耳机前。",
            effects: [
              { type: "bond", target: "all", amount: 2 },
              { type: "dropInspiration", rarity: "common" },
              { type: "coreStat", stat: "energy", amount: -9 },
            ],
          },
          {
            id: "era1-first-review-reply-read",
            weight: 1,
            tone: "neutral",
            title: "对方只回了个谢谢",
            text: "为了还原那声数拍，你们反复录到自己也错过末班车。回去的路上，平常只在群里发收款码的鼓手把长评又念了一遍。",
            effects: [
              { type: "bond", target: "all", amount: 1 },
              { type: "coreStat", stat: "energy", amount: -10 },
            ],
          },
        ],
      },
    ],
  },
  {
    id: "era1-cloudburst",
    pool: "equipment",
    title: "暴雨里排在第八十六位",
    text: "凌晨一点，刚把设备搬出后门，暴雨就把台阶淹了两级。叫了半小时车，前面还排着八十五人。保安举着卷帘门问，里面那卷保鲜膜够包几个鼓？",
    minMonth: 1,
    maxMonth: 60,
    once: true,
    weight: 1.5,
    choices: [
      {
        id: "era1-cloudburst-van",
        label: "加钱叫两辆厢式面包车送到家",
        hint: "拿车费换一觉，雨夜的等候费还得另算。",
        outcomes: [
          {
            id: "era1-cloudburst-van-ramp",
            weight: 3,
            tone: "positive",
            title: "师傅连斜坡板都带了",
            text: "司机以前送过钢琴，铺块板就把箱子推进去了。五个人两点前都到了家，第二天醒来才看见群里那张六百块的收据。",
            effects: [
              { type: "funds", amount: -600 },
              { type: "coreStat", stat: "energy", amount: 10 },
              { type: "coreStat", stat: "socialContacts", amount: 4 },
            ],
          },
          {
            id: "era1-cloudburst-van-stairs",
            weight: 1,
            tone: "neutral",
            title: "车等人也要打表",
            text: "侧门锁了，最后一只底鼓绕了半条街才装上车。两辆车多收了三百等候费，好歹大家还能回家睡个囫囵觉。",
            effects: [
              { type: "funds", amount: -900 },
              { type: "coreStat", stat: "energy", amount: 8 },
            ],
          },
        ],
      },
      {
        id: "era1-cloudburst-shelter",
        label: "把箱子抬回门厅，轮班守到天亮",
        hint: "一起守住这摊家当能更交心，换班睡塑料凳很熬人。",
        outcomes: [
          {
            id: "era1-cloudburst-shelter-vigil",
            weight: 2,
            tone: "positive",
            title: "谁也没叫下一个人",
            text: "说好一人一小时，第一班想让第二班多睡会儿，第二班早就醒着。天亮时五个人挤在门厅里，分完了保安送来的两根油条。",
            effects: [
              { type: "bond", target: "all", amount: 3 },
              { type: "coreStat", stat: "energy", amount: -12 },
            ],
          },
          {
            id: "era1-cloudburst-shelter-case",
            weight: 1,
            tone: "negative",
            title: "琴盒替大家吸足了水",
            text: "五个人守了一夜，偏偏忘了琴盒底下那摊水。大家凑在一起给琴擦干，谁也没怪最后一班。公账上多了一笔换盒的钱。",
            effects: [
              { type: "bond", target: "all", amount: 1 },
              { type: "coreStat", stat: "energy", amount: -14 },
              { type: "funds", amount: -450 },
            ],
          },
        ],
      },
    ],
  },
  {
    id: "era1-vintage-amp",
    pool: "equipment",
    title: "这台管箱上过杂志",
    text: "二手琴行老板指着一台掉皮的老管箱，说是本地传奇乐队巡演用过的原件。为证清白，他翻出一本旧杂志。照片里倒真有台箱子，被贝斯手挡住了。",
    minMonth: 1,
    maxMonth: 60,
    once: true,
    weight: 1.5,
    choices: [
      {
        id: "era1-vintage-amp-buy",
        label: "按成色砍价，买下这台老管箱",
        hint: "花钱给主音找音色，碰上老化的管子还要再掏一笔。",
        outcomes: [
          {
            id: "era1-vintage-amp-buy-sweet",
            weight: 2,
            tone: "positive",
            title: "开到三格刚好破音",
            text: "两千四成交。主音光靠手上的轻重，就弹出了原来踩三块踏板才有的声音，大家也跟着学会给那点沙哑留位置。",
            effects: [
              { type: "funds", amount: -2400 },
              { type: "coreStat", stat: "musicianship", amount: 2 },
              { type: "bond", target: "leadGuitar", amount: 2 },
            ],
          },
          {
            id: "era1-vintage-amp-buy-tubes",
            weight: 1,
            tone: "negative",
            title: "原装的管子也到岁数了",
            text: "第三天就得换管，连买带修花了三千二。主音倒是抱着刚修好的箱子录了一整晚，发来一段以前舍不得用的干净音色。",
            effects: [
              { type: "funds", amount: -3200 },
              { type: "bond", target: "leadGuitar", amount: 1 },
              { type: "coreStat", stat: "creativity", amount: 1 },
            ],
          },
        ],
      },
      {
        id: "era1-vintage-amp-demo",
        label: "替琴行做两晚试听，借来录一次",
        hint: "能认识一圈玩设备的人，也得在店里站着反复弹同一段。",
        outcomes: [
          {
            id: "era1-vintage-amp-demo-owner",
            weight: 1,
            tone: "positive",
            title: "照片里的贝斯手来了",
            text: "连弹两晚，手都快抬不起来了。那位贝斯手挤到前排，说当年这台也是借的，顺手拉你们进了本地乐手互助群。",
            effects: [
              { type: "coreStat", stat: "socialContacts", amount: 6 },
              { type: "coreStat", stat: "energy", amount: -8 },
              { type: "dropInspiration", rarity: "common" },
            ],
          },
          {
            id: "era1-vintage-amp-demo-counter",
            weight: 2,
            tone: "neutral",
            title: "每个进店的人都要听一遍",
            text: "两天弹了四十遍同一段，借来的箱子只够录一轨。好在修琴师傅听熟了，留了电话，说以后急活可以直接找他。",
            effects: [
              { type: "coreStat", stat: "socialContacts", amount: 4 },
              { type: "coreStat", stat: "energy", amount: -9 },
            ],
          },
        ],
      },
    ],
  },

  // 第 6–10 年 · shortVideoBoom
  {
    id: "era2-cabbage-cut",
    pool: "publicOpinion",
    title: "副歌一响就变白菜",
    text: "网红一扯领带，踩着你们十五秒的副歌从霸总变成一棵大白菜。变装视频一夜破千万，问歌名的评论埋在底下，热评第一是“唱歌的也是这棵菜吗？”对方约你们补拍下集。",
    minMonth: 61,
    maxMonth: 120,
    once: true,
    weight: 1.5,
    choices: [
      {
        id: "era2-cabbage-cut-duet",
        label: "全队穿上菜叶去合拍",
        hint: "借热度让人认脸，通宵拍摄很耗体力，队友也可能嫌丢人。",
        outcomes: [
          {
            id: "era2-cabbage-cut-duet-credits",
            weight: 2,
            tone: "positive",
            title: "这回菜叶上印了乐队名",
            text: "五棵菜蹦到天亮，汗把胸前的字都洇开了。好在有人逐帧认全了字，领着大伙儿找到了原曲。",
            effects: [
              { type: "coreStat", stat: "popularity", amount: 6 },
              { type: "coreStat", stat: "energy", amount: -12 },
            ],
          },
          {
            id: "era2-cabbage-cut-duet-sticker",
            weight: 1,
            tone: "negative",
            title: "鼓手成了打工人表情包",
            text: "最出圈的是鼓手凌晨四点扯下菜叶说“还得拍啊”。账号涨了粉，鼓手把群昵称改成了“下次请替身”。",
            effects: [
              { type: "coreStat", stat: "popularity", amount: 3 },
              { type: "coreStat", stat: "energy", amount: -12 },
              { type: "bond", target: "drums", amount: -2 },
            ],
          },
        ],
      },
      {
        id: "era2-cabbage-cut-live",
        label: "租棚拍一条从头唱到尾的现场",
        hint: "花棚租磨合整首歌，能留住多少人听完主歌就难说了。",
        outcomes: [
          {
            id: "era2-cabbage-cut-live-bridge",
            weight: 3,
            tone: "positive",
            title: "间奏也有人等了",
            text: "花九百块录到第三遍，吉他和贝斯终于把间奏咬齐了。底下有人贴了时间戳，离那十五秒还有一分多钟。",
            effects: [
              { type: "funds", amount: -900 },
              { type: "coreStat", stat: "musicianship", amount: 2 },
              { type: "coreStat", stat: "popularity", amount: 2 },
            ],
          },
          {
            id: "era2-cabbage-cut-live-skip",
            weight: 2,
            tone: "neutral",
            title: "进度条上长了座孤峰",
            text: "多租了一小时棚，最难的转调总算能一遍过。后台播放曲线画得很清楚，大伙儿还是直接拖到了白菜出场的地方。",
            effects: [
              { type: "funds", amount: -1200 },
              { type: "coreStat", stat: "musicianship", amount: 1 },
            ],
          },
        ],
      },
    ],
  },
  {
    id: "era2-scripted-feud",
    pool: "industry",
    title: "摔门也有分镜头",
    text: "音综导演把你和贝斯手叫到楼梯间，递来几页“聊天参考”。你嫌贝斯抢拍，贝斯手回敬你唱不准，摔门后留三秒空镜。最后一页印着拟上热搜的词条，连队名都打错了。",
    minMonth: 61,
    maxMonth: 120,
    once: true,
    weight: 1.5,
    choices: [
      {
        id: "era2-scripted-feud-act",
        label: "改对队名，跟贝斯手对词",
        hint: "内讧能抢到镜头，骂声却得贝斯手一个人扛。",
        outcomes: [
          {
            id: "era2-scripted-feud-act-makeup",
            weight: 3,
            tone: "neutral",
            title: "和好得等下周六",
            text: "吵架上了热搜，抱在一起笑场的镜头留给下期。贝斯手挨了一周私信轰炸，你发过去的宵夜地址一直没人回。",
            effects: [
              { type: "coreStat", stat: "popularity", amount: 5 },
              { type: "bond", target: "bass", amount: -1 },
            ],
          },
          {
            id: "era2-scripted-feud-act-cut",
            weight: 2,
            tone: "negative",
            title: "成片只剩一个人摔门",
            text: "剪辑掐掉了你挑事的前半段。乐队名字挤进热搜，贝斯手把整份台本摊在你面前，问下次能不能换你演坏人。",
            effects: [
              { type: "coreStat", stat: "popularity", amount: 3 },
              { type: "bond", target: "bass", amount: -3 },
            ],
          },
        ],
      },
      {
        id: "era2-scripted-feud-pass",
        label: "把台本退回去，只录舞台",
        hint: "队友知道你肯替大家挡事，节目组可能砍镜头、撤邀约。",
        outcomes: [
          {
            id: "era2-scripted-feud-pass-closeup",
            weight: 2,
            tone: "positive",
            title: "贝斯手挪到了你身边",
            text: "采访邀约没了。开唱前贝斯手把麦架往你这边挪了半米，原本各唱各的两句，五个人抢着凑过来和声。",
            effects: [
              { type: "bond", target: "all", amount: 2 },
              { type: "coreStat", stat: "socialContacts", amount: -2 },
            ],
          },
          {
            id: "era2-scripted-feud-pass-montage",
            weight: 1,
            tone: "neutral",
            title: "整首歌进了串烧",
            text: "正片里你们只剩八秒，连老歌迷都问是不是退赛了。贝斯手把八秒截下来当了群封面，五个人刚好都在。",
            effects: [
              { type: "bond", target: "all", amount: 1 },
              { type: "coreStat", stat: "popularity", amount: -3 },
            ],
          },
        ],
      },
    ],
  },
  {
    id: "era2-cart-jingle",
    pool: "industry",
    title: "独奏留给主播报券",
    text: "甲方发来《副歌微调版》，把摇滚副歌里那句“别再等我回家”改成了“第二件只要八块八”，要求连唱四遍，听一遍就得会。主音吉他手问独奏还留吗？对面回了个语音，说正好够报券。",
    minMonth: 61,
    maxMonth: 120,
    once: true,
    weight: 1.5,
    choices: [
      {
        id: "era2-cart-jingle-sell",
        label: "照着改，收下这笔带货费",
        hint: "现钱能顶一阵开销，主音吉他手辛苦写的独奏要给口播让路。",
        outcomes: [
          {
            id: "era2-cart-jingle-sell-repeat",
            weight: 2,
            tone: "positive",
            title: "甲方连返场都买了",
            text: "直播间一开唱就有人跟，甲方当晚续了一场。两笔钱到账，主音吉他手在谱上把自己的十六小节涂成了休止符。",
            effects: [
              { type: "funds", amount: 2800 },
              { type: "bond", target: "leadGuitar", amount: -1 },
            ],
          },
          {
            id: "era2-cart-jingle-sell-price",
            weight: 1,
            tone: "negative",
            title: "台下抢答了八块八",
            text: "钱一分没少给。下回专场唱到这句，前排齐刷刷报了价，主音吉他手放下拨片，站在台上给他们鼓了十六小节的掌。",
            effects: [
              { type: "funds", amount: 1400 },
              { type: "bond", target: "leadGuitar", amount: -3 },
              { type: "coreStat", stat: "popularity", amount: -2 },
            ],
          },
        ],
      },
      {
        id: "era2-cart-jingle-pitch",
        label: "自费做条新广告歌，原曲不动",
        hint: "拿棚钱练一回短歌写作，甲方不收也得自己结账。",
        outcomes: [
          {
            id: "era2-cart-jingle-pitch-chime",
            weight: 3,
            tone: "positive",
            title: "扫码那声正好是个咪",
            text: "收银机的提示音被你们编进了一段新旋律。甲方只肯付试稿费，抵完棚钱还差四百，队里倒攒下了半首新歌。",
            effects: [
              { type: "funds", amount: -400 },
              { type: "coreStat", stat: "creativity", amount: 2 },
              { type: "dropInspiration", rarity: "common" },
            ],
          },
          {
            id: "era2-cart-jingle-pitch-file",
            weight: 2,
            tone: "neutral",
            title: "试稿进了自己的硬盘",
            text: "甲方说只想买那句现成的，棚费全落在你们头上。临走前去掉报价格的音轨，剩下的倒是个挺俏皮的开场。",
            effects: [
              { type: "funds", amount: -1000 },
              { type: "coreStat", stat: "creativity", amount: 1 },
            ],
          },
        ],
      },
    ],
  },
  {
    id: "era2-fan-seniority",
    pool: "publicOpinion",
    title: "超话开始查工龄",
    text: "新粉在超话贴了打榜排班表，老粉掏出三十块的手写票根，问听了这么多年歌凭什么还要交作业。双方互挂了两百多条，最后一致要求官号主持公道。你刚找回密码，超话等级一级。",
    minMonth: 61,
    maxMonth: 120,
    once: true,
    weight: 1.5,
    choices: [
      {
        id: "era2-fan-seniority-chart",
        label: "官号转发排班表，注明自愿，试一周",
        hint: "集中投票能推高人气，老粉里帮忙跑场地的人可能就此撒手。",
        outcomes: [
          {
            id: "era2-fan-seniority-chart-rank",
            weight: 2,
            tone: "positive",
            title: "头一回挤进了榜单首页",
            text: "好多路人顺着榜单摸来听歌。以前帮着联系高校场地的学姐把通讯录传了过来，说往后就辛苦值日生了。",
            effects: [
              { type: "coreStat", stat: "popularity", amount: 6 },
              { type: "coreStat", stat: "socialContacts", amount: -2 },
            ],
          },
          {
            id: "era2-fan-seniority-chart-roll",
            weight: 1,
            tone: "negative",
            title: "自愿名单也标了缺勤",
            text: "位次往上爬了几格，没投票的老粉却被标红挂了出来。两地歌迷会的牵头人一起退群，巡演拼车群也散了。",
            effects: [
              { type: "coreStat", stat: "popularity", amount: 2 },
              { type: "coreStat", stat: "socialContacts", amount: -4 },
            ],
          },
        ],
      },
      {
        id: "era2-fan-seniority-radio",
        label: "不接打榜的茬，轮班开深夜点歌台",
        hint: "熬夜接两拨人的电话，费精力，也有机会从听众的故事里捡到新歌。",
        outcomes: [
          {
            id: "era2-fan-seniority-radio-room",
            weight: 3,
            tone: "positive",
            title: "两通电话来自同一间宿舍",
            text: "凌晨一点才听明白，前后两位听众隔了六届，睡过同一张下铺。你们困得眼睛打架，还是把床板背面那行小字记进了本子。",
            effects: [
              { type: "coreStat", stat: "energy", amount: -9 },
              { type: "coreStat", stat: "creativity", amount: 2 },
              { type: "dropInspiration", rarity: "rare" },
            ],
          },
          {
            id: "era2-fan-seniority-radio-hold",
            weight: 2,
            tone: "neutral",
            title: "点得最多的是等候音乐",
            text: "前半夜都在劝架，后半夜总算有人问电话占线时那段旋律叫什么。你们打着哈欠把这段随手弹的东西补完了。",
            effects: [
              { type: "coreStat", stat: "energy", amount: -10 },
              { type: "coreStat", stat: "creativity", amount: 1 },
            ],
          },
        ],
      },
    ],
  },
  {
    id: "era2-keyboard-offer",
    pool: "member",
    title: "键盘手的第十四薪",
    text: "大厂音乐部约键盘手喝了杯咖啡，开口月薪三万五，一年十四薪。键盘手转来两张截图，一张是岗位说明，一张是上回巡演分账，四百六十元，转账备注写着“含停车费”。",
    minMonth: 61,
    maxMonth: 120,
    once: true,
    weight: 1.5,
    choices: [
      {
        id: "era2-keyboard-offer-pay",
        label: "从公账补发键盘手的编曲费",
        hint: "补上一直没算的钱能留人情，乐队得掏现金，其他人也可能翻旧账。",
        outcomes: [
          {
            id: "era2-keyboard-offer-pay-credit",
            weight: 2,
            tone: "positive",
            title: "这次备注写了曲名",
            text: "转账刚收，键盘手就把下月的排练日期一一圈好，又把付款截图发给家里。这回终于能跟爸妈说清编曲也算上班。",
            effects: [
              { type: "funds", amount: -1800 },
              { type: "bond", target: "keyboard", amount: 3 },
            ],
          },
          {
            id: "era2-keyboard-offer-pay-ledger",
            weight: 1,
            tone: "negative",
            title: "贝斯手发来一张里程表",
            text: "键盘手收了钱，答应先把巡演跑完。常年兼司机的贝斯手翻出三年的过路票，问是不是也得先去面个试。",
            effects: [
              { type: "funds", amount: -1800 },
              { type: "bond", target: "keyboard", amount: 2 },
              { type: "bond", target: "bass", amount: -2 },
            ],
          },
        ],
      },
      {
        id: "era2-keyboard-offer-shift",
        label: "支持去试岗，全队改到下班后合练",
        hint: "能认识大厂里的音乐同行，往后几次排练都得熬到深夜。",
        outcomes: [
          {
            id: "era2-keyboard-offer-shift-guest",
            weight: 3,
            tone: "positive",
            title: "加班车捎来一位混音师",
            text: "晚上十点半，键盘手领着同组的混音师进门。对方一耳朵听出低频在打架，等大家调顺了，末班地铁也开走了。",
            effects: [
              { type: "coreStat", stat: "socialContacts", amount: 6 },
              { type: "bond", target: "keyboard", amount: 1 },
              { type: "coreStat", stat: "energy", amount: -8 },
            ],
          },
          {
            id: "era2-keyboard-offer-shift-delay",
            weight: 2,
            tone: "neutral",
            title: "散会时间仅供参考",
            text: "键盘手把你拉进了配乐接活群，又发来一句“马上散会”。排练室里四个人正好凑一桌牌，打到快十二点才凑齐一支乐队。",
            effects: [
              { type: "coreStat", stat: "socialContacts", amount: 4 },
              { type: "coreStat", stat: "energy", amount: -10 },
            ],
          },
        ],
      },
    ],
  },
  {
    id: "era2-critic-loop",
    pool: "publicOpinion",
    title: "过门陪人考了四年研",
    text: "乐评大V写了三千字论证你们江郎才尽，末尾夸道“这几位最适合陪人考研，从我一战听到四战，连过门都没换过”。底下有人把四首歌的过门剪在一起。你听了两遍，认错了三首。",
    minMonth: 61,
    maxMonth: 120,
    once: true,
    weight: 1.5,
    choices: [
      {
        id: "era2-critic-loop-quiz",
        label: "转发长文，拿四段过门办有奖竞猜",
        hint: "花奖金把嘲讽变成一次宣传，答题的人未必会留下听歌。",
        outcomes: [
          {
            id: "era2-critic-loop-quiz-winner",
            weight: 3,
            tone: "positive",
            title: "八百块一道听力题",
            text: "奖金让一批人戴上耳机做起听力题。开奖那天，除了中奖者来领钱，还有好多人问第三题那首歌现场唱不唱。",
            effects: [
              { type: "funds", amount: -800 },
              { type: "coreStat", stat: "popularity", amount: 5 },
            ],
          },
          {
            id: "era2-critic-loop-quiz-key",
            weight: 2,
            tone: "neutral",
            title: "答案传得比题目快",
            text: "五分钟就有人把标准答案贴进抽奖群。官号多了些关注，八百块顺利发出，中奖感言只有四个字“感谢博主”。",
            effects: [
              { type: "funds", amount: -800 },
              { type: "coreStat", stat: "popularity", amount: 2 },
            ],
          },
        ],
      },
      {
        id: "era2-critic-loop-rewrite",
        label: "禁用老过门，下一场直接试新编",
        hint: "逼自己换写法能打开思路，现场接不住的歌迷可能会走。",
        outcomes: [
          {
            id: "era2-critic-loop-rewrite-space",
            weight: 2,
            tone: "positive",
            title: "空出来的两拍有了回声",
            text: "鼓手把那串熟悉的鼓花换成两拍空白，贝斯顺势绕出一条新旋律。有老粉嫌改得太狠，听完就取关了。散场时三个场工在哼那条贝斯线。",
            effects: [
              { type: "coreStat", stat: "creativity", amount: 2 },
              { type: "coreStat", stat: "popularity", amount: -2 },
              { type: "dropInspiration", rarity: "common" },
            ],
          },
          {
            id: "era2-critic-loop-rewrite-miss",
            weight: 1,
            tone: "negative",
            title: "全场大合唱提前进了",
            text: "新写的转折挺妙，偏偏前排照旧张了嘴，独自唱完两句。散场视频传开，评论说你们连自己的歌都接不上了。",
            effects: [
              { type: "coreStat", stat: "creativity", amount: 1 },
              { type: "coreStat", stat: "popularity", amount: -4 },
            ],
          },
        ],
      },
    ],
  },

  // 第 11–15 年 · festivalRevival
  {
    id: "era3-noon-slot",
    pool: "performance",
    title: "压轴压到了午饭点",
    text: "头部音乐节开演前一晚，群里发来《演出时间表最终版7》。压轴让给了流量偶像。你问晚上九点怎么改成了中午十二点，统筹说，“老师，您还是第一个官宣的。”",
    minMonth: 121,
    maxMonth: 180,
    once: true,
    weight: 1.5,
    choices: [
      {
        id: "era3-noon-slot-accept",
        label: "接午场，让主办补差价",
        hint: "多拿一笔改档费，照原时间订了车票的歌迷可就赶不上了。",
        outcomes: [
          {
            id: "era3-noon-slot-accept-lunch",
            weight: 3,
            tone: "neutral",
            title: "第一排人手一根烤肠",
            text: "补贴随尾款到账。台下路过的倒是听完了，几个跟了五站的老面孔只赶上你们在餐车旁边吃饭。",
            effects: [
              { type: "funds", amount: 1800 },
              { type: "coreStat", stat: "popularity", amount: -2 },
            ],
          },
          {
            id: "era3-noon-slot-accept-gates",
            weight: 2,
            tone: "negative",
            title: "安检口听完了全场",
            text: "主办按约打了钱，开闸却晚了四十分钟。官博下面全是隔着围挡拍的返场，配文清一色是“来早了，明年再来”。",
            effects: [
              { type: "funds", amount: 1800 },
              { type: "coreStat", stat: "popularity", amount: -5 },
            ],
          },
        ],
      },
      {
        id: "era3-noon-slot-side",
        label: "换去副舞台，照旧九点开唱",
        hint: "让赶晚场的人还能见到你们，临时重排两台流程会得罪统筹。",
        outcomes: [
          {
            id: "era3-noon-slot-side-fireworks",
            weight: 2,
            tone: "positive",
            title: "谢谢隔壁放的烟花",
            text: "副歌刚起，主舞台的烟花在你们背后炸开了。这段合唱传了一整周，唯独统筹没回你们那句“明年见”。",
            effects: [
              { type: "coreStat", stat: "popularity", amount: 6 },
              { type: "coreStat", stat: "socialContacts", amount: -3 },
            ],
          },
          {
            id: "era3-noon-slot-side-front",
            weight: 1,
            tone: "neutral",
            title: "人少，个个都在前排",
            text: "大伙儿如约赶到，还捡了几个走错台却听上瘾的新歌迷。散场时统筹把你们的对接人换成了公共邮箱。",
            effects: [
              { type: "coreStat", stat: "popularity", amount: 2 },
              { type: "coreStat", stat: "socialContacts", amount: -2 },
            ],
          },
        ],
      },
    ],
  },
  {
    id: "era3-wedding-encore",
    pool: "life",
    title: "份子钱随到了返场",
    text: "当年开面包车拉你们巡演的老周结婚，想请全队在婚礼上返个场。婚庆发来流程单，给你们留了六分钟，底下还特意用红笔标了句“地毯押金两千，底鼓别伸脚钉”。",
    minMonth: 121,
    maxMonth: 180,
    once: true,
    weight: 1.5,
    choices: [
      {
        id: "era3-wedding-encore-rent",
        label: "租齐全套家伙，连鼓毯一起带上",
        hint: "给老周还原一趟老巡演，大家都念这份情，租金和运费从公账出。",
        outcomes: [
          {
            id: "era3-wedding-encore-rent-van",
            weight: 3,
            tone: "positive",
            title: "司机终于坐到了第一排",
            text: "老周搂着新娘说，以前每次都在外头看车，今天头一回看全这首歌。结租金时，五个人抢着在备注里写“车费”。",
            effects: [
              { type: "funds", amount: -1200 },
              { type: "bond", target: "all", amount: 3 },
            ],
          },
          {
            id: "era3-wedding-encore-rent-overtime",
            weight: 2,
            tone: "negative",
            title: "唱了六分钟，超时两钟头",
            text: "接亲车队堵在高架上，器材行按小时续费。等开席的工夫，五个人挤在一张圆桌旁，倒把当年闹掰的那趟巡演聊开了。",
            effects: [
              { type: "funds", amount: -2200 },
              { type: "bond", target: "all", amount: 1 },
            ],
          },
        ],
      },
      {
        id: "era3-wedding-encore-acoustic",
        label: "借司仪两支麦，改成桌边弹唱",
        hint: "用一晚休息时间重编老歌，试试五个人不用电也能玩出什么花样。",
        outcomes: [
          {
            id: "era3-wedding-encore-acoustic-glasses",
            weight: 2,
            tone: "positive",
            title: "碰杯声正好在反拍上",
            text: "昨晚排到眼皮打架的空拍，被亲友们一声干杯填满了。你们回去听录像，决定给下一首歌也留个让人插嘴的地方。",
            effects: [
              { type: "coreStat", stat: "creativity", amount: 2 },
              { type: "coreStat", stat: "energy", amount: -8 },
              { type: "dropInspiration", rarity: "common" },
            ],
          },
          {
            id: "era3-wedding-encore-acoustic-duet",
            weight: 1,
            tone: "neutral",
            title: "一支麦得留给抽奖",
            text: "临上场又少了一支麦。五个没睡够的人轮流探头接一句，意外试出了老周开车时最爱跟唱的那种轮唱。",
            effects: [
              { type: "coreStat", stat: "creativity", amount: 1 },
              { type: "coreStat", stat: "energy", amount: -9 },
            ],
          },
        ],
      },
    ],
  },
  {
    id: "era3-venue-hotpot",
    pool: "life",
    title: "倒闭七年，群主喊饭",
    text: "你们第一次卖票演出的那家 Livehouse 倒闭七年了。老板忽然在旧群里约周六吃涮肉，正撞上全队难得凑齐的排练。群公告还挂着“每队领水六瓶，超出自理”。",
    minMonth: 121,
    maxMonth: 180,
    once: true,
    weight: 1.5,
    choices: [
      {
        id: "era3-venue-hotpot-host",
        label: "排练改期，包两桌把老同行找齐",
        hint: "花一笔饭钱把断了的联系续上，接龙的人未必都能到。",
        outcomes: [
          {
            id: "era3-venue-hotpot-host-tour",
            weight: 2,
            tone: "positive",
            title: "一桌凑齐半条巡演线",
            text: "当年轮流找你们借镲片的几个人，如今各管着一家小场地。你去前台买了两桌的单，回来时纸桌布上已经画好了路线。",
            effects: [
              { type: "funds", amount: -1600 },
              { type: "coreStat", stat: "socialContacts", amount: 8 },
            ],
          },
          {
            id: "era3-venue-hotpot-host-empty",
            weight: 1,
            tone: "negative",
            title: "接龙二十位，实到七位",
            text: "两桌套餐没法退。你们五个陪老板和老调音师吃到打烊，重新加上了调音师的微信，临走每人拎走两斤冻羊肉。",
            effects: [
              { type: "funds", amount: -1600 },
              { type: "coreStat", stat: "socialContacts", amount: 4 },
            ],
          },
        ],
      },
      {
        id: "era3-venue-hotpot-tape",
        label: "开席前见老板，借首演录像回去合排",
        hint: "拿当年的现场练配合，赶在老同行来前就走，难免被人说架子大。",
        outcomes: [
          {
            id: "era3-venue-hotpot-tape-cue",
            weight: 3,
            tone: "positive",
            title: "原来收尾看的是肩膀",
            text: "录像里鼓手一抬肩，五个人就收得干干净净。照着练了两遍又齐了。旧群里有人问，如今约你们吃饭是不是得走商务。",
            effects: [
              { type: "coreStat", stat: "musicianship", amount: 2 },
              { type: "coreStat", stat: "socialContacts", amount: -2 },
            ],
          },
          {
            id: "era3-venue-hotpot-tape-camera",
            weight: 2,
            tone: "neutral",
            title: "镜头全程对着贝斯的手",
            text: "靠这段偏心的录像，大家总算抠准了间奏里那串切分。想把视频发给当年的暖场乐队，才发现早被移出了小群。",
            effects: [
              { type: "coreStat", stat: "musicianship", amount: 1 },
              { type: "coreStat", stat: "socialContacts", amount: -2 },
            ],
          },
        ],
      },
    ],
  },
  {
    id: "era3-scalper-refunds",
    pool: "publicOpinion",
    title: "一张票卖三场的钱",
    text: "专场原价一百八，黄牛挂到五百四。官博底下吵翻了，有人催着开退票，有人怕票又回到黄牛手里。一对小两口只抢到一张，另一位排在候补第十八名。",
    minMonth: 121,
    maxMonth: 180,
    once: true,
    weight: 1.5,
    choices: [
      {
        id: "era3-scalper-refunds-queue",
        label: "垫手续费，退票按原价回流候补",
        hint: "歌迷能原价退票，愿意再来捧场。手续费和空座损失由乐队扛。",
        outcomes: [
          {
            id: "era3-scalper-refunds-queue-pair",
            weight: 2,
            tone: "positive",
            title: "第十八名发来了合照",
            text: "另一位终于等到了一张原价票。合照底下全在问下站哪天开票，财务在群里默默贴了张手续费长截图。",
            effects: [
              { type: "funds", amount: -1200 },
              { type: "coreStat", stat: "popularity", amount: 5 },
            ],
          },
          {
            id: "era3-scalper-refunds-queue-empty",
            weight: 1,
            tone: "negative",
            title: "售罄的场子空了两排",
            text: "最后一批退款到账时，外地候补的人已经赶不上车了。大家夸你们退得痛快，票务把空座和手续费一并从分账里扣了。",
            effects: [
              { type: "funds", amount: -2400 },
              { type: "coreStat", stat: "popularity", amount: 2 },
            ],
          },
        ],
      },
      {
        id: "era3-scalper-refunds-matinee",
        label: "加开午场，换场能原价再买一张",
        hint: "多卖一场票，让落单的歌迷有伴，五个人得连唱两场。",
        outcomes: [
          {
            id: "era3-scalper-refunds-matinee-full",
            weight: 3,
            tone: "positive",
            title: "黄牛也开始求退票了",
            text: "午场挤满了成双结对的人，分账多出一截。晚场唱到最后，你得把话筒递给观众，自己只负责把嘴张圆。",
            effects: [
              { type: "funds", amount: 2600 },
              { type: "coreStat", stat: "energy", amount: -14 },
            ],
          },
          {
            id: "era3-scalper-refunds-matinee-gap",
            weight: 2,
            tone: "neutral",
            title: "两场中间只够吃碗面",
            text: "换场的人多，新卖的票刚够付完加班费再赚几百块。你们在后台分了一碗面，第二拨观众已经开始喊名字了。",
            effects: [
              { type: "funds", amount: 600 },
              { type: "coreStat", stat: "energy", amount: -12 },
            ],
          },
        ],
      },
    ],
  },
  {
    id: "era3-vinyl-delay",
    pool: "album",
    title: "黑胶还在排队过生日",
    text: "首专十周年纪念黑胶，预售页写的发货日就是今天。压盘厂临时插进一个大单，你们还得等两个月。有位买家又来问客服了：“我再搬一次家，收货地址还能改吗？”",
    minMonth: 121,
    maxMonth: 180,
    once: true,
    weight: 1.5,
    choices: [
      {
        id: "era3-vinyl-delay-booklet",
        label: "把随盘纪念册签好，先单独寄一趟",
        hint: "让预购的歌迷准时收到周年礼物，公账要多扛一轮包装和邮费。",
        outcomes: [
          {
            id: "era3-vinyl-delay-booklet-notes",
            weight: 3,
            tone: "positive",
            title: "十年前的错别字也签了",
            text: "你们在复刻的歌词页上逐本改了错字。歌迷晒出五种笔迹，连没买唱片的人也来找茬了。快递站送了你们一卷胶带当大客户礼。",
            effects: [
              { type: "funds", amount: -1800 },
              { type: "coreStat", stat: "popularity", amount: 5 },
            ],
          },
          {
            id: "era3-vinyl-delay-booklet-return",
            weight: 2,
            tone: "neutral",
            title: "确实有人又搬了一次家",
            text: "十几本册子绕了半个中国才送到。收到的人都来报了平安，快递员也来了一趟，找你们补收转寄费。",
            effects: [
              { type: "funds", amount: -2100 },
              { type: "coreStat", stat: "popularity", amount: 2 },
            ],
          },
        ],
      },
      {
        id: "era3-vinyl-delay-rebate",
        label: "收工厂的延期补偿，等齐了再发",
        hint: "拿到一笔现金补偿，预购的歌迷还得干等，可能一气之下取关。",
        outcomes: [
          {
            id: "era3-vinyl-delay-rebate-countdown",
            weight: 3,
            tone: "neutral",
            title: "评论区开始每日打卡",
            text: "赔款先到了。接下来两个月，每条动态的热评都是“今天压了吗”，新歌发出来那天也没例外。",
            effects: [
              { type: "funds", amount: 1500 },
              { type: "coreStat", stat: "popularity", amount: -2 },
            ],
          },
          {
            id: "era3-vinyl-delay-rebate-refunds",
            weight: 2,
            tone: "negative",
            title: "十一周年再来通知我",
            text: "工厂又顺延了两周。老歌迷把当初催大家下单的帖子改成了退款教程，赔款填完退单的窟窿只剩几百块。",
            effects: [
              { type: "funds", amount: 500 },
              { type: "coreStat", stat: "popularity", amount: -5 },
            ],
          },
        ],
      },
    ],
  },
  {
    id: "era3-drummer-stairs",
    pool: "member",
    title: "鼓手把巡演表按楼层排了",
    text: "全队体检报告出来，鼓手的腰椎亮了黄灯。过了一会儿，群里多了份巡演表，按楼层从高到低排好。鼓手圈出头三站，问了一句：“这几家有货梯吗？”",
    minMonth: 121,
    maxMonth: 180,
    once: true,
    weight: 1.5,
    choices: [
      {
        id: "era3-drummer-stairs-hire",
        label: "走公账，给没电梯的几站请搬运",
        hint: "花钱让鼓手放心跟队，老楼加层费可能比车费还贵。",
        outcomes: [
          {
            id: "era3-drummer-stairs-hire-seat",
            weight: 2,
            tone: "positive",
            title: "鼓手头一次空手进场",
            text: "师傅把鼓箱一件件送上了楼。鼓手在台口愣了半天，散场后才跟你说，其实来之前连替班的人都找好了。",
            effects: [
              { type: "funds", amount: -1500 },
              { type: "bond", target: "drums", amount: 3 },
            ],
          },
          {
            id: "era3-drummer-stairs-hire-landing",
            weight: 1,
            tone: "negative",
            title: "三楼半按四楼收",
            text: "师傅说夹层也算一层，超重另计。鼓手想把差价转给你，转账退回去两次，第三次发来一句“下趟还跟你们走”。",
            effects: [
              { type: "funds", amount: -2500 },
              { type: "bond", target: "drums", amount: 2 },
            ],
          },
        ],
      },
      {
        id: "era3-drummer-stairs-rota",
        label: "鼓手管清点，另外四人轮班搬",
        hint: "分担苦活能让全队更亲近，演出前就得先耗掉一轮体力。",
        outcomes: [
          {
            id: "era3-drummer-stairs-rota-relay",
            weight: 3,
            tone: "positive",
            title: "楼梯拐角也得听鼓手数拍",
            text: "鼓手在楼上喊一二三，四个人接力把箱子送到台边。大家瘫在台阶上喘气，总算知道以前该给谁多分一份钱。",
            effects: [
              { type: "bond", target: "all", amount: 2 },
              { type: "coreStat", stat: "energy", amount: -8 },
            ],
          },
          {
            id: "era3-drummer-stairs-rota-spares",
            weight: 2,
            tone: "neutral",
            title: "还有个小的在车上",
            text: "最后那袋五金比底鼓还沉。四个人又下去了一趟，上来时鼓手已经拧开四瓶水，按各自的习惯插好了吸管。",
            effects: [
              { type: "bond", target: "all", amount: 1 },
              { type: "coreStat", stat: "energy", amount: -10 },
            ],
          },
        ],
      },
    ],
  },

  // 第 16–20 年 · aiAndLegacy
  {
    id: "era4-ai-double",
    pool: "industry",
    title: "榜一比我更像我",
    text: "音乐平台拿你们十五年的曲库喂出了一个AI乐队，打着“原班平替”的旗号霸榜三周。你妈把新歌转来，说这回咬字清楚多了。平台问你愿不愿意给它录一句认证语音。",
    minMonth: 181,
    maxMonth: 240,
    once: true,
    weight: 1.5,
    choices: [
      {
        id: "era4-ai-double-license",
        label: "录认证语音，谈一笔分成",
        hint: "有钱分，也等于亲口把一部分听众介绍给了替身。",
        outcomes: [
          {
            id: "era4-ai-double-license-share",
            weight: 3,
            tone: "neutral",
            title: "收款人倒是写对了",
            text: "第一笔分成够付一趟巡演的车钱。平台把两个主页并排放，真人这边少了些关注，转过去的还回来教大伙儿怎么省会员费。",
            effects: [
              { type: "funds", amount: 12000 },
              { type: "coreStat", stat: "popularity", amount: -3 },
            ],
          },
          {
            id: "era4-ai-double-license-search",
            weight: 2,
            tone: "negative",
            title: "找真人请再点一下",
            text: "搜队名先听见你亲口推荐平替，往下翻两屏才到你们。分成按时到账，鼓手问能不能拿这笔钱把自己的名字买回来。",
            effects: [
              { type: "funds", amount: 8000 },
              { type: "coreStat", stat: "popularity", amount: -6 },
              { type: "bond", target: "drums", amount: -2 },
            ],
          },
        ],
      },
      {
        id: "era4-ai-double-booth",
        label: "自费搭台，跟平替来场盲听",
        hint: "花场租把人请回现场，认出你们的也许只有前排那几位。",
        outcomes: [
          {
            id: "era4-ai-double-booth-breath",
            weight: 2,
            tone: "positive",
            title: "后排听见有人给你换气",
            text: "唱到长句，台下习惯性替你接了最后两个字。幕布还没拉开，大家就知道该往哪边喊了。场租花了五千，这段录像传了好几天。",
            effects: [
              { type: "funds", amount: -5000 },
              { type: "coreStat", stat: "popularity", amount: 6 },
              { type: "dropInspiration", rarity: "rare" },
            ],
          },
          {
            id: "era4-ai-double-booth-mother",
            weight: 1,
            tone: "neutral",
            title: "你妈这次投对了",
            text: "两边票数差不多。你妈说幕布短了一截，左边那双鞋一唱高音就踮右脚。花五千搭的台子，最后靠一段脚部特写引来些新听众。",
            effects: [
              { type: "funds", amount: -5000 },
              { type: "coreStat", stat: "popularity", amount: 2 },
            ],
          },
        ],
      },
    ],
  },
  {
    id: "era4-debut-cover",
    pool: "album",
    title: "那声喂也算歌词吗",
    text: "一支年轻地下乐队翻唱了你们二十年前录得毛毛糙糙的首支单曲，连中途接电话那声“喂”都学了。老听众翻箱倒柜晒起刻录碟，催你们把原版重新上架。",
    minMonth: 181,
    maxMonth: 240,
    once: true,
    weight: 1.5,
    choices: [
      {
        id: "era4-debut-cover-restore",
        label: "出钱抢救旧硬盘，原封不动重发",
        hint: "趁怀旧潮把人带回原版，数据恢复按盘收费，救回来多少得看运气。",
        outcomes: [
          {
            id: "era4-debut-cover-restore-call",
            weight: 2,
            tone: "positive",
            title: "电话那头的人也来了",
            text: "两千块救回的母带比刻录碟多了十秒。评论区有人认领那通电话，说当年是催你们下来搬车。好多人专程来听这十秒。",
            effects: [
              { type: "funds", amount: -2000 },
              { type: "coreStat", stat: "popularity", amount: 5 },
            ],
          },
          {
            id: "era4-debut-cover-restore-disc",
            weight: 1,
            tone: "negative",
            title: "恢复出三百张桌面壁纸",
            text: "几块硬盘查完，三千块花了，歌只剩个快捷方式。最后借老听众的碟转了一版，倒有一小拨人顺着寻碟启事找回来了。",
            effects: [
              { type: "funds", amount: -3000 },
              { type: "coreStat", stat: "popularity", amount: 2 },
            ],
          },
        ],
      },
      {
        id: "era4-debut-cover-reply",
        label: "重录一版，唱唱电话那头的人",
        hint: "换个角度写首单能长创作本事，只想听原样的老听众会扫兴。",
        outcomes: [
          {
            id: "era4-debut-cover-reply-line",
            weight: 3,
            tone: "positive",
            title: "等了二十年终于接通",
            text: "你们从那声“喂”往下写了另一头的半辈子。有人嫌货不对板取消关注，那支小乐队倒把两版接起来唱成了一通长途。",
            effects: [
              { type: "coreStat", stat: "creativity", amount: 3 },
              { type: "dropInspiration", rarity: "rare" },
              { type: "coreStat", stat: "popularity", amount: -2 },
            ],
          },
          {
            id: "era4-debut-cover-reply-skip",
            weight: 2,
            tone: "neutral",
            title: "原版求档楼盖得更高了",
            text: "新写的两段对白把整首歌串了起来。来找刻录碟的人没听完就走了，临走还在置顶评论下互相留了邮箱。",
            effects: [
              { type: "coreStat", stat: "creativity", amount: 2 },
              { type: "coreStat", stat: "popularity", amount: -3 },
            ],
          },
        ],
      },
    ],
  },
  {
    id: "era4-catalog-buyout",
    pool: "industry",
    title: "老歌折合几期房贷",
    text: "流媒体平台开价一次性买断全部老歌版权。五个人在饭桌底下各按各的计算器，只有键盘手举了手，问以后想把自己写的歌放进孩子的毕业短片，得找谁批。",
    minMonth: 181,
    maxMonth: 240,
    once: true,
    weight: 1.5,
    choices: [
      {
        id: "era4-catalog-buyout-sell",
        label: "整包签掉，把买断款打进公账",
        hint: "拿到大笔周转金，老歌往后给谁用由平台拍板，队里有人咽不下这口气。",
        outcomes: [
          {
            id: "era4-catalog-buyout-sell-wire",
            weight: 3,
            tone: "neutral",
            title: "公账头一回能存定期",
            text: "十二万到账，大家轮流点开余额看了一遍。键盘手把毕业短片的配乐换成了孩子自己弹的那首，没再往群里发过小样。",
            effects: [
              { type: "funds", amount: 120000 },
              { type: "bond", target: "keyboard", amount: -5 },
              { type: "storyTag", operation: "add", tag: "老歌版权已买断" },
            ],
          },
          {
            id: "era4-catalog-buyout-sell-ad",
            weight: 2,
            tone: "negative",
            title: "散伙歌卖起了整装全包",
            text: "十二万到账第二天，电梯里的装修广告就用上了那首散伙歌。热评问你们能不能顺便拆墙。五个人一路坐过了楼层。",
            effects: [
              { type: "funds", amount: 120000 },
              { type: "bond", target: "all", amount: -4 },
              { type: "coreStat", stat: "popularity", amount: -4 },
              { type: "storyTag", operation: "add", tag: "老歌版权已买断" },
            ],
          },
        ],
      },
      {
        id: "era4-catalog-buyout-keep",
        label: "留下版权，付钱把旧账和署名理清",
        hint: "让每个写过歌的人都能说上话，查旧合同和补分账要动用存款。",
        outcomes: [
          {
            id: "era4-catalog-buyout-keep-credit",
            weight: 2,
            tone: "positive",
            title: "终于找齐当年那六个人",
            text: "查账花了六千。第六个人是首专里吹口哨的场务，补上署名后给你们介绍了两家厂牌。键盘手今晚就把老歌拷回了家。",
            effects: [
              { type: "funds", amount: -6000 },
              { type: "bond", target: "all", amount: 3 },
              { type: "coreStat", stat: "socialContacts", amount: 6 },
              { type: "storyTag", operation: "add", tag: "老歌版权留队" },
            ],
          },
          {
            id: "era4-catalog-buyout-keep-split",
            weight: 1,
            tone: "neutral",
            title: "分账表里还有个网名",
            text: "翻了三本电话簿才找到当年的合写人。查账费加上补付的分成花了一万二，好在这回每个人手里都留了一份签过字的明细。",
            effects: [
              { type: "funds", amount: -12000 },
              { type: "bond", target: "all", amount: 2 },
              { type: "storyTag", operation: "add", tag: "老歌版权留队" },
            ],
          },
        ],
      },
    ],
  },
  {
    id: "era4-documentary",
    pool: "publicOpinion",
    title: "散伙还得补拍一条",
    text: "电视台的纪录片组想跟拍乐队最后一年。你们连哪天散伙都没定，导演已经在勘景了。他指着后台那张折叠桌，问五个人平时吵架能不能尽量坐同一边。",
    minMonth: 181,
    maxMonth: 240,
    once: true,
    weight: 1.5,
    choices: [
      {
        id: "era4-documentary-access",
        label: "给摄制组后台证，散场也别关机",
        hint: "让更多人看见台下的日子，队友得拿最后一点私人空间来换。",
        outcomes: [
          {
            id: "era4-documentary-access-meal",
            weight: 2,
            tone: "positive",
            title: "收视最高的是分盒饭",
            text: "观众记住了每个人不吃什么，还给下站寄来一箱没香菜的酱。倒是从那天起，大家吃饭开始各找各的角落了。",
            effects: [
              { type: "coreStat", stat: "popularity", amount: 7 },
              { type: "bond", target: "all", amount: -2 },
            ],
          },
          {
            id: "era4-documentary-access-door",
            weight: 1,
            tone: "negative",
            title: "门关上了，领夹麦还开着",
            text: "贝斯手在走廊借钱周转的电话进了预告片。节目预约人数翻了一番，贝斯手摘下麦克风，连你的电话也不接了。",
            effects: [
              { type: "coreStat", stat: "popularity", amount: 4 },
              { type: "bond", target: "bass", amount: -5 },
            ],
          },
        ],
      },
      {
        id: "era4-documentary-diary",
        label: "机位止步台口，后台自己拍日记",
        hint: "每个人都能决定留下什么，收工还得轮流值夜班整理素材。",
        outcomes: [
          {
            id: "era4-documentary-diary-view",
            weight: 3,
            tone: "positive",
            title: "五个人拍了五次回头",
            text: "剪到天亮才发现，每个人下台都回头拍了还没走完的队友。你们决定五段全留，谁也没舍得按快进。",
            effects: [
              { type: "bond", target: "all", amount: 3 },
              { type: "coreStat", stat: "energy", amount: -12 },
              { type: "dropInspiration", rarity: "rare" },
            ],
          },
          {
            id: "era4-documentary-diary-files",
            weight: 2,
            tone: "neutral",
            title: "五个文件都叫最终版",
            text: "半宿用来找充电线，半宿用来认文件。导演只收了两分钟，剩下那些乱七八糟的片段，倒是每个人都拷了一份。",
            effects: [
              { type: "bond", target: "all", amount: 2 },
              { type: "coreStat", stat: "energy", amount: -10 },
            ],
          },
        ],
      },
    ],
  },
  {
    id: "era4-backstage-homework",
    pool: "member",
    title: "陪家长加班算亲子活动吗",
    text: "贝斯手的孩子第一次来后台看排练。老师留的周记叫《家长陪我做的一件事》。你第三次喊“最后一遍”的时候，孩子拿橡皮把“家长”和“我”换了个位置。",
    minMonth: 181,
    maxMonth: 240,
    once: true,
    weight: 1.5,
    choices: [
      {
        id: "era4-backstage-homework-conduct",
        label: "续半小时棚，让孩子指挥一遍",
        hint: "多付棚租，试试跟着一双完全不按拍子来的手编曲。",
        outcomes: [
          {
            id: "era4-backstage-homework-conduct-pencil",
            weight: 2,
            tone: "positive",
            title: "铅笔停在半空",
            text: "孩子想了想下一笔写什么，五个人跟着停了整整四拍。再进来那一下比原版好听。半小时八百块，编曲署名用铅笔写的。",
            effects: [
              { type: "funds", amount: -800 },
              { type: "coreStat", stat: "creativity", amount: 2 },
              { type: "dropInspiration", rarity: "rare" },
            ],
          },
          {
            id: "era4-backstage-homework-conduct-bell",
            weight: 1,
            tone: "neutral",
            title: "指挥要求重来一遍",
            text: "孩子学会了你那句口头禅，半小时又续了半小时。好歹试出个新结尾，五件乐器按放学排路队的顺序挨个退场。",
            effects: [
              { type: "funds", amount: -1600 },
              { type: "coreStat", stat: "creativity", amount: 1 },
            ],
          },
        ],
      },
      {
        id: "era4-backstage-homework-leave",
        label: "今天到这儿，让贝斯手陪孩子吃晚饭",
        hint: "给一家人腾出一个完整的晚上，没合过的尾奏就得上台见分晓。",
        outcomes: [
          {
            id: "era4-backstage-homework-leave-dinner",
            weight: 3,
            tone: "positive",
            title: "周记里添了一碗热馄饨",
            text: "两个人赶上了校门口最后一锅馄饨。贝斯手发来半页密密麻麻的周记。第二天尾奏还是有点散，好在大家都记得看鼓手。",
            effects: [
              { type: "bond", target: "bass", amount: 4 },
              { type: "coreStat", stat: "musicianship", amount: -1 },
            ],
          },
          {
            id: "era4-backstage-homework-leave-coda",
            weight: 2,
            tone: "negative",
            title: "一首歌收了三次尾",
            text: "尾奏里有人按老谱收，有人按新谱走，灯光师也跟着黑了三次。贝斯手把两张谱都收好，说谢谢你让孩子等到了一次准点下班。",
            effects: [
              { type: "bond", target: "bass", amount: 3 },
              { type: "coreStat", stat: "musicianship", amount: -1 },
              { type: "coreStat", stat: "popularity", amount: -2 },
            ],
          },
        ],
      },
    ],
  },
  {
    id: "era4-last-supper",
    pool: "life",
    title: "五碗炒面欠了二十年",
    text: "把日历翻到二十周年安可夜的前一晚。旧排练室原址的面馆明早交铺，五个人赶来吃最后一顿夜宵。老板从玻璃板底下抽出张欠条，五碗炒面，三十块。背面是你的字，“等红了，请全场。”",
    minMonth: 181,
    maxMonth: 240,
    once: true,
    weight: 1.5,
    choices: [
      {
        id: "era4-last-supper-treat",
        label: "照欠条办，今晚全店都算我们的",
        hint: "拿公账请满屋人吃面，让明天的观众今晚就有个故事可讲。",
        outcomes: [
          {
            id: "era4-last-supper-treat-table",
            weight: 2,
            tone: "positive",
            title: "加蛋也算你们的吗",
            text: "你说算。有人把欠条拍上网，赶来吃面的人坐到了店外。结了两千六的账，明天没抢到票的人今晚也跟你们合唱了一遍。",
            effects: [
              { type: "funds", amount: -2600 },
              { type: "coreStat", stat: "popularity", amount: 6 },
              { type: "dropInspiration", rarity: "epic" },
            ],
          },
          {
            id: "era4-last-supper-treat-queue",
            weight: 1,
            tone: "negative",
            title: "最后五碗打了包",
            text: "消息传得太快，连隔壁散场的影厅都排了过来。你们忙着签名让座，花了四千八，五个人最后蹲在路边各吃各的凉面。",
            effects: [
              { type: "funds", amount: -4800 },
              { type: "coreStat", stat: "popularity", amount: 3 },
              { type: "bond", target: "all", amount: -1 },
            ],
          },
        ],
      },
      {
        id: "era4-last-supper-stay",
        label: "还上面钱，手机扣下，就咱五个",
        hint: "五个人好好叙叙旧，明天上台可就没那么多精神了。",
        outcomes: [
          {
            id: "era4-last-supper-stay-keys",
            weight: 3,
            tone: "positive",
            title: "五把钥匙居然都在",
            text: "聊到天快亮，鼓手掏出旧排练室的钥匙。接着是第二把，第三把。老板擦完桌子，等你们把五把都摆齐了才关灯。",
            effects: [
              { type: "funds", amount: -30 },
              { type: "bond", target: "all", amount: 5 },
              { type: "coreStat", stat: "energy", amount: -15 },
              { type: "dropInspiration", rarity: "epic" },
            ],
          },
          {
            id: "era4-last-supper-stay-split",
            weight: 2,
            tone: "neutral",
            title: "每人六块，还是平摊",
            text: "三十块转了五次才收齐。聊到凌晨两点，你问明晚演完去哪儿吃。老板把收款码撕下来，翻过来写了个新地址。",
            effects: [
              { type: "funds", amount: -30 },
              { type: "bond", target: "all", amount: 3 },
              { type: "coreStat", stat: "energy", amount: -10 },
            ],
          },
        ],
      },
    ],
  },
] as const;
