// 「単語,代表の訳|別解,品詞,発音」の順。サンプルは外部と通信しません。
window.sampleDecks = function () {
  const data = {
    "日常英単語": `journey,旅行|旅,名詞,ˈdʒɜːrni
sunlight,日光|日の光|陽光,名詞,ˈsʌnlaɪt
comfortable,快適な|心地よい|楽な,形容詞,ˈkʌmftəbl
improve,改善する|向上する|上達する|向上させる,動詞,ɪmˈpruːv
curious,好奇心の強い|好奇心旺盛な|不思議な,形容詞,ˈkjʊriəs
discover,発見する|見つける,動詞,dɪˈskʌvər
habit,習慣|癖,名詞,ˈhæbɪt
breeze,そよ風|微風,名詞,briːz
borrow,借りる,動詞,ˈbɑːroʊ
delicious,おいしい|美味しい,形容詞,dɪˈlɪʃəs
promise,約束|約束する,名・動,ˈprɑːmɪs
forest,森|森林,名詞,ˈfɔːrɪst
carefully,注意深く|慎重に|丁寧に,副詞,ˈkerfəli
neighbor,隣人|近所の人,名詞,ˈneɪbər
arrive,到着する|着く,動詞,əˈraɪv
quiet,静かな|静か,形容詞,ˈkwaɪət
forget,忘れる,動詞,fərˈɡet
share,共有する|分け合う|シェアする,動詞,ʃer
weather,天気|天候,名詞,ˈweðər
choose,選ぶ|選択する,動詞,tʃuːz
enough,十分な|十分に|十分,形・副,ɪˈnʌf
ordinary,普通の|平凡な|ありふれた,形容詞,ˈɔːrdəneri
visit,訪れる|訪問する|訪ねる,動詞,ˈvɪzɪt
remember,覚えている|思い出す|覚える,動詞,rɪˈmembər
future,未来|将来,名詞,ˈfjuːtʃər
prepare,準備する|用意する,動詞,prɪˈper
almost,ほとんど|もう少しで|ほぼ,副詞,ˈɔːlmoʊst
honest,正直な|誠実な,形容詞,ˈɑːnɪst
purpose,目的|意図,名詞,ˈpɜːrpəs
relax,くつろぐ|リラックスする|休む,動詞,rɪˈlæks`,
    "ビジネス英語": `deadline,締め切り|締切|期限|締切り
schedule,予定|日程|スケジュール
proposal,提案|企画書|提案書
invoice,請求書|送り状
negotiate,交渉する
budget,予算
client,顧客|依頼人|取引先
contract,契約|契約書
confirm,確認する
profit,利益|利潤
expense,費用|経費|支出
strategy,戦略
revenue,収益|収入|売上高
colleague,同僚
meeting,会議|打ち合わせ
branch,支店|支社
feedback,意見|反応|フィードバック
approve,承認する|認める
estimate,見積もり|見積り|見積もる
deliver,配達する|届ける|納品する`,
    "TOEIC 頻出単語": `available,利用できる|利用可能な|入手できる|空いている
opportunity,機会|好機|チャンス
require,必要とする|要求する
purchase,購入する|購入|買う
announce,発表する|知らせる
facility,施設|設備
applicant,応募者|申請者|志願者
experience,経験|体験
attend,出席する|参加する
provide,提供する|供給する
reduce,減らす|削減する
increase,増加する|増える|増加|増やす
annual,毎年の|年次の|年間の
recently,最近|近ごろ
request,依頼|要求|依頼する|要求する
submit,提出する
postpone,延期する
participate,参加する
equipment,設備|装置|機器|備品
maintain,維持する|保つ
notice,通知|お知らせ|気づく
temporary,一時的な|臨時の
recommend,勧める|推薦する|おすすめする
responsible,責任がある|責任のある|担当している`,
    "旅行英会話": `Where is the station?,駅はどこですか|駅はどこですか？
How much is this?,これはいくらですか|これはいくらですか？
I have a reservation.,予約しています|予約してあります
Can I pay by card?,カードで払えますか|カードで払えますか？|カードは使えますか
I'd like to check in.,チェックインしたいです|チェックインをお願いします
May I see the menu?,メニューを見せてください|メニューを見せてもらえますか
The check,お会計|お勘定
Where are we?,ここはどこですか|ここはどこですか？
I'm lost.,道に迷いました|迷いました
A window seat,窓側の席|窓際の席
A round trip,往復|往復旅行
Could you help me?,手伝っていただけますか|助けてください|手伝ってくれますか
Take me to the airport.,空港までお願いします|空港まで連れて行ってください
Is breakfast included?,朝食は含まれていますか|朝食は含まれていますか？
No thank you.,結構です|いいえ結構です|いいえ、結構です
Have a nice day!,良い一日を|よい一日を|良い一日を！`,
  };
  const rows = {};
  for (const [name, lines] of Object.entries(data)) {
    rows[name] = lines.split("\n").map((line, i) => {
      const [word, translation, pos, pronunciation] = line.split(",");
      const [meaning, ...aliases] = translation.split("|");
      return { word, meaning, aliases, pos, pronunciation, memorylevel: [2, 1, 0, 3, 0, 4, 1][i % 7] };
    });
  }
  return Study.parseDecks({ json_wordsID_list: Object.keys(rows), json_wordsID_word_mean: rows }, "sample");
};
