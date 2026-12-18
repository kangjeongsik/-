const fields="birthInfo|first|second|name|calendar|solar|lunar|leap|birth|time|unknown|gender|male|female|invalid|future|relationship|partners|married|dating|friends|consent|consentShare|confirm|back|edit|price|noCharge|terminal|pay|pending|recover|approved|begin|topic|question|draw|shuffle|reveal|read|loading|failed|retry|finish|order|notice|paymentError|card|upright|reversed|erase|done".split("|");
const copy={
en:"Birth details|First person|Second person|Name (optional)|Calendar|Solar|Lunar|Leap month|Birth date (YYYY-MM-DD)|Birth time (24-hour)|Unknown|Sex used for the chart|Male|Female|Check the calendar and birth date.|The birth date cannot be in the future.|Your relationship|Partners|Married|Getting to know each other|Friends|We both agree to use our birth details for this reading.|If you share the compatibility certificate, anyone with the link can see both nicknames.|Review your selection|Back|Edit|Price|No charge · ₩0|The payment terminal is unavailable. Ask a staff member for help.|Pay by card|Checking…|Resume this order|Your reading is ready to begin|Start reading|Choose a topic|Choose one question|Pick three cards|Shuffle the deck|Your three cards|See my reading|Preparing your reading. Please do not pay again.|We couldn't prepare your reading. You can retry using the same order without paying again.|Try again without paying|End session|Order number|For entertainment only. This is not financial, legal or medical advice.|We couldn't proceed with this order. Check the terminal or ask staff before trying again.|Card|Upright|Reversed|Delete digit|Done",
ja:"出生情報|お一人目|お二人目|お名前（任意）|暦|新暦|旧暦|うるう月|生年月日（年-月-日）|出生時刻（24時間表記）|不明|命式の計算に使う性別|男性|女性|暦の種類と生年月日を確認してください。|未来の日付は入力できません。|お二人の関係|恋人|夫婦|交際前|友人|二人とも鑑定に出生情報を使うことに同意します。|相性証明書を共有すると、リンクを持っている人に二人のニックネームが表示されます。|選択内容を確認|戻る|修正|料金|請求なし・₩0|決済端末が利用できません。スタッフにお尋ねください。|カードで支払う|確認中…|この受付を再開|鑑定を始められます|鑑定を始める|テーマを選ぶ|質問を一つ選ぶ|カードを3枚選ぶ|カードをシャッフル|選んだ3枚|鑑定結果を見る|鑑定結果を準備しています。支払いをやり直す必要はありません。|鑑定結果を作成できませんでした。追加料金なしで同じ受付からやり直せます。|追加料金なしで再試行|終了|受付番号|娯楽を目的とした内容です。金融・法律・医療に関する助言ではありません。|受付を続けられませんでした。再試行する前に端末を確認するか、スタッフにお尋ねください。|カード|正位置|逆位置|一桁消す|入力完了",
"zh-CN":"出生资料|第一位|第二位|姓名（选填）|历法|公历|农历|闰月|出生日期（年-月-日）|出生时间（24小时制）|不清楚|排盘所用性别|男|女|请核对历法和出生日期。|出生日期不能晚于今天。|两人的关系|恋人|夫妻|暧昧期|朋友|双方均同意将出生资料用于本次解读。|如分享合缘证书，获得链接的人可以看到双方的昵称。|核对所选内容|返回|修改|价格|不扣款 · ₩0|支付终端暂不可用，请咨询工作人员。|刷卡支付|正在确认…|恢复此订单|可以开始解读了|开始解读|选择主题|选择一个问题|请选择三张牌|洗牌|你选的三张牌|查看解读|正在准备解读，请勿重复付款。|未能生成解读，你可以在同一订单中免费重试。|免费重试|结束|订单号|仅供娱乐，不作为财务、法律或医疗建议。|订单暂无法继续。重试前请检查终端或咨询工作人员。|塔罗牌|正位|逆位|删除一位|完成"
};
export const foreignJourneyCopy=Object.fromEntries(Object.entries(copy).map(([locale,row])=>{
 const values=row.split("|"); if(values.length!==fields.length)throw new Error("Incomplete journey copy: "+locale);
 return [locale,Object.fromEntries(fields.map((key,i)=>[key,values[i]]))];
}));
export const foreignJourneyProducts=Object.freeze(["saju","tarot","couple","premium","annual"]);
export const foreignTopics={
 love:["Love","恋愛","恋爱"],crush:["A crush","片思い","心动对象"],reunion:["Reconnecting","復縁","复合"],money:["Money","お金","金钱"],work:["Work","仕事","工作"],study:["Study","勉強","学习"],business:["Business","事業","经营"],relationships:["Relationships","人間関係","人际关系"],career:["Career","進路・転職","职业发展"],general:["General guidance","今の自分","综合指引"]
};
const questions={
love:[
"Should I share how I feel?|今の気持ちを伝えるべき？|现在该表达心意吗？",
"Should we take the next step?|二人の関係を進めるべき？|我们的关系该更进一步吗？",
"Why have we felt distant lately?|最近、距離を感じるのはなぜ？|为什么最近感觉疏远了？",
"How can we stop having the same argument?|同じことで言い争うのを減らすには？|怎样减少反复发生的争吵？"],
crush:[
"Do they feel the same way?|相手も私に好意がある？|对方也对我有好感吗？",
"Should I ask them to meet first?|私から会おうと誘うべき？|我要先约对方见面吗？",
"Should I text again if they rarely reply?|返事が少ないけど、また連絡するべき？|对方回复不多，我要再发消息吗？",
"Is it a good time to tell them how I feel?|今、告白してもいい？|现在适合表白吗？"],
reunion:[
"Is it okay to get back in touch?|もう一度連絡してもいい？|可以重新联系对方吗？",
"Would the same problems return if we got back together?|復縁しても同じ問題が起きる？|复合后还会遇到同样的问题吗？",
"Do I miss them or want to get back together?|寂しいだけ？それとも復縁したい？|我只是想念对方，还是想复合？",
"Do we need one last conversation?|最後にもう一度話すべき？|我们需要最后谈一次吗？"],
money:[
"Where is my money going?|何にお金が消えている？|钱都花到哪里了？",
"Is there a way to earn more?|収入を増やす機会はある？|有增加收入的机会吗？",
"Is now the time for a big purchase?|今、大きな買い物をしてもいい？|现在适合大额消费吗？",
"Should I build an emergency fund first?|まず生活予備費を貯めるべき？|应该先存应急金吗？"],
work:[
"Should I take on a new role?|新しい役割を引き受けるべき？|该承担新职责吗？",
"What should I cut back when work piles up?|仕事が重なったら何を減らす？|工作太多时应该先减少什么？",
"Will my work get the credit it deserves?|働いた分だけ認めてもらえる？|我的工作会得到应有的认可吗？",
"How can I work better with my colleagues?|同僚と仕事を進めやすくするには？|怎样和同事配合得更好？"],
study:[
"Should I change how I study?|勉強方法を変えるべき？|要改变学习方法吗？",
"What should I focus on right before the exam?|試験直前は何に集中する？|考试前应该重点复习什么？",
"What can I do when I'm not motivated to study?|勉強のやる気が出ないときは？|不想学习的时候该怎么办？",
"Which subject should I work on first?|どの科目を優先する？|应该先学哪门科目？"],
business:[
"Should I launch the new product now?|新商品は今、発売するべき？|现在该推出新产品吗？",
"Is it time to expand the business?|今、事業を拡大してもいい？|现在适合扩大经营吗？",
"Should I work with this partner?|この相手と組むべき？|我该与这位伙伴合作吗？",
"What should I look at to improve repeat purchases?|リピート購入を増やすには何を見る？|想提高复购，该先关注什么？"],
relationships:[
"How can I say no to a request?|断りたいお願いには何と言う？|不想答应的请求，该怎么拒绝？",
"How can I ease the awkwardness with a friend?|友達との気まずさを解消するには？|怎样缓解和朋友之间的尴尬？",
"Am I the only one putting effort into this relationship?|この関係を大切にしているのは私だけ？|只有我在维系这段关系吗？",
"Should I try joining a new group?|新しい集まりに参加してみるべき？|要不要加入一个新团体？"],
career:[
"Should I start looking for a new job?|今、転職の準備をするべき？|现在该准备换工作吗？",
"What kind of work suits me?|どんな仕事が私に合う？|什么工作适合我？",
"Should I accept this new offer?|新しいオファーを受けるべき？|该接受这个新机会吗？",
"Which skill should I build first?|まずどんなスキルを身につける？|我应该先培养哪项技能？"],
general:[
"Should I start what I've been putting off?|先延ばしにしていたことを今始めるべき？|要现在开始一直拖延的事吗？",
"What should I take care of first?|今、何を最優先にする？|现在最应该先处理什么？",
"Should I change how things are going?|今の流れを変えてもいい？|现在该改变现状吗？",
"Should I push a little harder or take a break?|もう少し頑張る？それとも休む？|再努力一点，还是休息一下？"]
};
export function foreignTarotQuestion(topic,index,locale){
 const i=["en","ja","zh-CN"].indexOf(locale);
 return questions[topic]?.[index]?.split("|")[i];
}
export function foreignTopic(topic,locale){return foreignTopics[topic]?.[["en","ja","zh-CN"].indexOf(locale)];}
