export interface MemberTalentProfile {
  memberId: string;
  talentName: string;
  summary: string;
  drawbackHint: string;
  effects: {
    leadWriterScoreFloor?: number;
    leadWriterViralBonus?: number; // 比例值，0.25 表示 25%。下方以 Percent 结尾的字段用 25 表示 25%。
    leadWriterReputationBonus?: number;
    rehearsalMusicianshipBonus?: number;
    encoreBonusPercent?: number;
    hangoutEnergyBonus?: number;
    hangoutBondBonus?: number;
    sideGigPayoutBonusPercent?: number;
    inspirationDropBonusPercent?: number;
    lowEnergyMoodPenalty?: boolean; // 精力低于 30
    noShowMoodPenalty?: boolean; // 连续三个月没有演出
  };
  groupChatLines: {
    hangout: string[];
    releaseHit: string[];
    lowMoney: string[];
    annualRecap: string[];
  };
}

export const MEMBER_TALENTS: MemberTalentProfile[] = [
  {
    memberId: "gu-yanchuan",
    talentName: "双琴校准",
    summary: "让顾言川主创能抬高评分下限，跟他排练还能多涨演奏。",
    drawbackHint: "精力低于三十还在抠泛音，越抠越烦躁。",
    effects: {
      leadWriterScoreFloor: 1.1,
      rehearsalMusicianshipBonus: 2,
      lowEnergyMoodPenalty: true,
    },
    groupChatLines: {
      hangout: [
        "靠窗那桌，五个座。琴放我这边，避开上菜的路。",
        "刚才说最后再过一遍的是我。这顿我请。",
        "谁的拨片掉蘸料里了？黄的，零点七三。",
      ],
      releaseHit: [
        "有人扒了双吉他谱。第二页错了两处，我跟他讲。还有，扒得真好。",
        "我刷新了三次，播放量没看错，逗号是隔三位打一个。",
      ],
      lowMoney: [
        "散弦我有。断哪根报哪根，别整套换。",
        "下次带插线板来我家分声部练。楼上小孩八点半睡，咱们准时收。",
      ],
      annualRecap: [
        "毕业那张谱子背面写着“等有空再排”。今年又排满了一本。",
        "我知道你们听得出第七遍跟第六遍没区别。谢谢你们陪我弹了第八遍。",
      ],
    },
  },
  {
    memberId: "lin-jianxia",
    talentName: "推弦留客",
    summary: "想靠现场多拿安可就带林见夏，一记推弦能把人从门口拽回来。",
    drawbackHint: "连着三个月没上台，说话就容易带刺。",
    effects: {
      encoreBonusPercent: 20,
      noShowMoodPenalty: true,
    },
    groupChatLines: {
      hangout: [
        "吃啥都行。谁再发投票我就直接下单了啊。",
        "门口那桌冲我招手，我坐下才发现人家在喊服务员。你们在哪儿？",
        "烤茄子给我留半个，我去把老板店里那把琴调一下。忍不了了。",
      ],
      releaseHit: [
        "谁说前奏太长来着？热评第一在问有没有加长版。",
        "火了是吧。那下回拼盘我能不能把被砍的那首加回去？",
      ],
      lowMoney: [
        "可以少拿点。让咱们自己买票进去演，免谈。",
        "我白琴上那块磕掉的漆不用补，预算挪给车费。看着还挺凶的。",
      ],
      annualRecap: [
        "今年最爽的事，有一回我背对台下弹了半首，知道人都没走。",
        "我每次说随便排第几个都行，其实挺想压轴的。明年争一个吧。",
      ],
    },
  },
  {
    memberId: "zhou-jibai",
    talentName: "弦外之音",
    summary: "缺灵感就找周既白，交给他主创的双吉他编排还容易挣口碑。",
    drawbackHint: "精力低于三十时，半句修改意见都能让他焦虑。",
    effects: {
      leadWriterReputationBonus: 8,
      inspirationDropBonusPercent: 12,
      lowEnergyMoodPenalty: true,
    },
    groupChatLines: {
      hangout: [
        "我在楼下。能不能把靠门那把椅子留给我？我带了一板效果器……",
        "刚才隔壁桌那句“你先别到家”，我想借来当歌名。",
        "不用等我，面坨了。还有，你们笑那段我录下来了，做尾奏行吗？",
      ],
      releaseHit: [
        "好多条评论都提到右耳那把吉他。那轨我静音了两天才舍得放出来。",
        "有人说听完又坐了一趟环线。我去看了下，他那条线一圈要八十分钟。",
      ],
      lowMoney: [
        "挂闲鱼半天了，有个人问能不能拿鹦鹉换我的延迟。活的。",
        "这回干声先录好吧，空间感我回去慢慢做，棚里一小时够我吃一周了。",
      ],
      annualRecap: [
        "以前给你发小样，我得盯着那个“已读”熬半宿。今年敢发语音直接哼了。",
        "翻了一下，今年我写得最顺的几段，都是从你们弹错的地方接着写的。",
      ],
    },
  },
  {
    memberId: "xu-zhiyao",
    talentName: "老地方见",
    summary: "队里刚吵过架就让许知遥约饭，聚餐多涨好感也多回精力。",
    drawbackHint: "嘴上总说都行，真受了委屈也得别人先问。",
    effects: {
      hangoutBondBonus: 4,
      hangoutEnergyBonus: 7,
    },
    groupChatLines: {
      hangout: [
        "学校后门那家搬到巷子口啦。老板问咱还要不要拿脸盆装炒饭。",
        "都行呀。上回说再也不吃香菜的那位，你那份我单点了。",
        "我翻到吉他社仓库钥匙了……谁有空陪我去还一下，顺便吃碗馄饨？",
      ],
      releaseHit: [
        "社团群活了，上一条还是收毕业服的通知。",
        "有人把咱们的歌配在毕业视频里。我把人家全班名字看完了，一个都不认识。",
      ],
      lowMoney: [
        "旧琴包侧袋摸出五十，夹在一张社费收据里。谢谢当年的我。",
        "贝斯箱子还借得到的。学弟说拿两张签过名的海报去换就行。",
      ],
      annualRecap: [
        "当年说好只替你们弹一场毕业演出的。好在后来谁也没提这茬。",
        "今年合照里我总在最边上，洗照片的师傅看熟了，特意叮嘱别把我裁掉。",
      ],
    },
  },
  {
    memberId: "tang-wenzhou",
    talentName: "救场身价",
    summary: "让唐闻舟带队接活能多拿四分之一酬劳，排练也多涨演奏。",
    drawbackHint: "习惯照着谱子干活，临开场改调得先跟他商量。",
    effects: {
      sideGigPayoutBonusPercent: 25,
      rehearsalMusicianshipBonus: 1,
    },
    groupChatLines: {
      hangout: [
        "我从后门过来，路过那家砂锅粥。留几份？",
        "大桌要等四十分钟。小桌拼两张，现在能吃。",
        "账结了。开车的三位没算酒钱，明细往上翻。",
      ],
      releaseHit: [
        "今天三个主办来问档期。先别回价，我打听一下他们给别团开多少。",
        "以前替过的几支团今天都在转。贝斯手群里倒是安静，估计都在干活。",
      ],
      lowMoney: [
        "尾款我去催。上次他说财务休产假，孩子应该会走路了。",
        "周六有个商场开业，两套歌单，管饭，现结。最迟几点能到？",
      ],
      annualRecap: [
        "以前年底算演了多少场，今年特意算了算，有多少场是跟你们演的。",
        "今年填职业那一栏，我把自由职业划掉，写了贝斯手。",
      ],
    },
  },
  {
    memberId: "shen-anning",
    talentName: "十五秒低音",
    summary: "让沈安宁主创更容易出爆款，她刷着评论也能给全队捡来灵感。",
    drawbackHint: "精力低于三十还守着后台数据，越看越焦躁。",
    effects: {
      leadWriterViralBonus: 0.25,
      inspirationDropBonusPercent: 6,
      lowEnergyMoodPenalty: true,
    },
    groupChatLines: {
      hangout: [
        "动筷动筷，我拍的是锅底冒泡，没拍你们脸。",
        "谁刚在店铺点评里写的“低频很足”？人家卖的是螺蛳粉啊。",
        "今天手机扣桌上，谁先翻谁买单。等我先把这条定时发出去。",
      ],
      releaseHit: [
        "我妈发来一个广场舞视频，问这段噔噔噔的我会不会弹。妈，那就是我。",
        "救命，合拍里那只猫每次都比我早半拍进，点赞还比咱多。",
      ],
      lowMoney: [
        "后台可提现八块六。满十块才能提。我再发个弹贝斯的手部特写试试。",
        "补光灯退了，明天趁太阳没下班把宣传照拍了。",
      ],
      annualRecap: [
        "年底清收藏，发现我存得最多的是路人拍的糊视频。能听见他们跟唱。",
        "以前怕人家听不到贝斯，今年有人在评论里教别人怎么哼我的那一段了。",
      ],
    },
  },
  {
    memberId: "wei-xingzhi",
    talentName: "人形节拍器",
    summary: "想把全队演奏练扎实就选魏行之，每次排练额外多涨四点。",
    drawbackHint: "精力低于三十时听见有人抢拍，脸色就变了。",
    effects: {
      rehearsalMusicianshipBonus: 4,
      lowEnergyMoodPenalty: true,
    },
    groupChatLines: {
      hangout: [
        "我还有两站。到店刚好上菜，现在点。",
        "今晚不练。群里那个六点半的闹钟是我自己的，发错了。",
        "走回去二十二分钟，等车还要二十五。跟我走的楼下集合。",
      ],
      releaseHit: [
        "跑团群里今天发了三份歌单，三份都有咱们。",
        "街舞社拿咱们的歌排齐舞了。看了四遍，最后那个停顿落得真齐。",
      ],
      lowMoney: [
        "排练室按整点计费。今晚楼下先把结构过了，再上去开钟。",
        "鼓皮还能撑。先把大家回程的票买上，越拖越贵。",
      ],
      annualRecap: [
        "年初一关节拍器，咱们一首能快十二拍。上回关了一整晚，没人发现。",
        "我也有不想起床的早上。一看群里有个人已经到楼下了，就起来了。",
      ],
    },
  },
  {
    memberId: "su-tang",
    talentName: "抬手起跳",
    summary: "苏棠举起鼓棒就能带全场喊安可，跟她排练还能多涨演奏。",
    drawbackHint: "连续三个月没演出，见着空舞台就来气。",
    effects: {
      encoreBonusPercent: 16,
      rehearsalMusicianshipBonus: 1,
      noShowMoodPenalty: true,
    },
    groupChatLines: {
      hangout: [
        "我到啦！听见有人喊再来一份就往那桌走。",
        "老板说谁能一口气报完这页菜名送盘毛豆。水递我，先润个嗓子。",
        "今晚谁都别拦我，我得去隔壁桌问问那大姐在哪儿烫的头，甩半天都没散。",
      ],
      releaseHit: [
        "那条说鼓是电脑敲的，麻烦把我手上这俩泡拍给他！开美颜啊！",
        "楼下琴行一排小孩都在打咱们的歌，老师追出来问我能不能出个慢点的版本哈哈哈。",
      ],
      lowMoney: [
        "商演要我们穿玩偶服？行啊，给熊猫那俩爪子开个孔，我得握棒。",
        "这周末我去婚庆队打鼓，出门接亲得穿红的。谁有大红短袖？队服翻面算吗？",
      ],
      annualRecap: [
        "当初从台下挤上去救场，包还托人看着呢。谁想到后来就坐稳那张鼓凳了。",
        "有场只来了八个人，我看得清清楚楚，八个人全跳了。值了！",
      ],
    },
  },
  {
    memberId: "han-zimo",
    talentName: "万物皆鼓",
    summary: "韩子墨在队更容易捡到灵感，让他主创还能靠鼓点把歌传开。",
    drawbackHint: "一个结尾能试出十版，定稿前记得替他喊停。",
    effects: {
      inspirationDropBonusPercent: 20,
      leadWriterViralBonus: 0.12,
    },
    groupChatLines: {
      hangout: [
        "听语音第六秒。后厨剁馅那个切分，是不是比我昨天那版顺？",
        "有人吃完了吗，借我两个空碗。保证不拿筷子敲，用手。",
        "外卖到了。楼下电动车刚才叫了四次，对，是我。采个样。",
      ],
      releaseHit: [
        "热榜上三个拆鼓视频，三种打法，都跟我不一样。第二种我想学。",
        "评论区在吵最后到底几拍。要不先别公布答案？我得回家打开工程数数。",
      ],
      lowMoney: [
        "快递盒先留一下，我刚刷到一个纸箱鼓教程，评论说承重一百四十斤。",
        "能退掉一副鼓刷。刚试了下，家里给猫梳毛那个也行，猫有点意见。",
      ],
      annualRecap: [
        "今年录了两百多条奇怪的声音，最喜欢那条叫“五个人同时打喷嚏未遂”。",
        "谢谢你们每次听完我说“我有个想法”，都还愿意再坐五分钟。",
      ],
    },
  },
  {
    memberId: "chen-xingyao",
    talentName: "宵夜和弦",
    summary: "连轴转后和陈星遥吃顿饭，能额外补足十五点精力还涨好感。",
    drawbackHint: "照顾起别人就忘了自己，累了也只说还好。",
    effects: {
      hangoutEnergyBonus: 15,
      hangoutBondBonus: 2,
    },
    groupChatLines: {
      hangout: [
        "刚下班的慢慢来，你的砂锅我让阿姨晚点再架火。",
        "今晚咱们坐外头吧，里面有电视，坐最边上的人说什么都听不清。",
        "谁今天不想说话，坐我旁边就行。我得剥完这一盘虾。",
      ],
      releaseHit: [
        "私信里有个姑娘说拿咱们的歌当起床铃，今天终于爬起来去面试了。想问问她面得怎么样。",
        "音乐厅看门的叔叔把链接发给我了。他还记得咱们搬琴刮掉的那块墙皮。",
      ],
      lowMoney: [
        "这两天谁在拿饼干当晚饭呀？来我家吧，我爸又寄了一箱挂面。",
        "拼车钱先从我这儿出。上回有人为了省那十几块，背着琴走到脚起泡。",
      ],
      annualRecap: [
        "以前搬那台旧琴，得等散场了才好意思喊人。今年每次一抬头，另一头都有人了。",
        "今年最想存起来的声音，是有天我说有点累，你们四个一起说那就回家。",
      ],
    },
  },
  {
    memberId: "song-qinghe",
    talentName: "备用音色库",
    summary: "宋清和备足音色去接活能多收钱，担任主创还能抬高评分下限。",
    drawbackHint: "精力低于三十再临时换设备，容易急眼。",
    effects: {
      sideGigPayoutBonusPercent: 18,
      leadWriterScoreFloor: 0.7,
      lowEnergyMoodPenalty: true,
    },
    groupChatLines: {
      hangout: [
        "定位发了两个。第一个是店门，第二个是能把琴箱推进去的门。",
        "已订五人桌。备注里那个“需电源”是上次复制过来的，今晚不用带琴。",
        "更正一下，刚发的是上周的菜单。这周酸菜鱼便宜六块。",
      ],
      releaseHit: [
        "来问前奏音色的人有点多。我把参数写成图了，麻烦置顶，别再转我手机号。",
        "刚在商场听到了，左声道没响。问过了，是他们那排喇叭坏了。虚惊一场。",
      ],
      lowMoney: [
        "租琴单上多算了两只延音踏板。钱退回来了，大家看下到账没。",
        "转接头按颜色贴好标签了。各位，咱们去年光这个就买了十七个。",
      ],
      annualRecap: [
        "今年备份盘里有个文件夹叫“可以直接上台”。以前我只敢写“待确认”。",
        "每次演完你们都会把线按我教的绕好。这个我一直想夸，今天补上。",
      ],
    },
  },
  {
    memberId: "lu-sixian",
    talentName: "前奏定调",
    summary: "想冲乐评口碑就让陆思弦主创，她写的前奏还能抬高评分下限。",
    drawbackHint: "精力低于三十再听见要砍前奏，准要上火。",
    effects: {
      leadWriterReputationBonus: 10,
      leadWriterScoreFloor: 0.4,
      lowEnergyMoodPenalty: true,
    },
    groupChatLines: {
      hangout: [
        "不去那家。上次吃完出来，衣服上的油烟味比我那段铺底音还长。",
        "就天桥底下那摊。抬头能看见火车从楼缝里过去，我想在那儿坐会儿。",
        "给我点碗干拌。还有，刚才我说删掉，是删我那轨，你们别会错意。",
      ],
      releaseHit: [
        "看到没，收藏最多的那段，恰好是开会时大家都说该剪掉的那四十秒。",
        "乐评人写了八百字分析那个音色。先别告诉他，那是我家冰箱压缩机。",
      ],
      lowMoney: [
        "商单我接。把“高级一点”问清楚，到底要弦乐还是要听起来像一平十万的样板间。",
        "合成器不卖。拿去给人录两条广告，大概就能把房租补上。",
      ],
      annualRecap: [
        "今年有一次，我在台上松开最后一个键，全场都等着那点余音散完。记很久了。",
        "有两回我坚持要改，后来发现原版好听。趁跨年承认一下，别截图。",
      ],
    },
  },
  {
    memberId: "player",
    talentName: "全场接唱",
    summary: "你领唱时更容易带出安可，散场再约顿饭还能多涨全队好感。",
    drawbackHint: "精力低于三十还把杂事全揽下，难免跟队友急。",
    effects: {
      encoreBonusPercent: 6,
      hangoutBondBonus: 1,
      lowEnergyMoodPenalty: true,
    },
    groupChatLines: {
      hangout: [
        "今晚不聊排期。谁先聊谁洗下次排练室那五个杯子。包括我。",
        "我还在公司楼下等车，先帮我点碗不辣的。明天这嗓子还得用。",
        "靠墙那把吉他是我的，帮我看一眼，我出去接个电话假装还在工位上。",
      ],
      releaseHit: [
        "我在工位上戴着口罩笑了半小时。领导刚问我是不是拿到别家的录用了。",
        "下回唱到副歌我想把话筒递出去试试。万一真有人接呢。",
      ],
      lowMoney: [
        "账本更新了。红的那行是我算重了，改完还是红的，浅了点。",
        "房租各留各的，谁也别往里垫了。我去问问上次那家年会还缺不缺人唱歌。",
      ],
      annualRecap: [
        "今年有回在台上忘了词，一回头，四张嘴都在给我提词。好险，也真好。",
        "明年的群名我就改个年份了啊。五个人，一个都别退。",
      ],
    },
  },
];
