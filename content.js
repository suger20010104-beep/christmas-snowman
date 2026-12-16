// ====== 여기만 수정하세요 ======
// type: "gift" → 팝업으로 선물/메시지 표시, "link" → 버튼으로 다른 페이지 이동
const YEAR = 2026;
const CONTENT = {
 20:{type:"quiz",title:"OX 퀴즈쇼",qs:[
  {q:"우리 밴드 관리인은 루돌프다.",a:false},
  {q:"우리 밴드 폐장일은 크리스마스다.",a:false},
  {q:"우리 밴드 외부지 모양은 눈사람이다.",a:false},
  {q:"우리 밴드 첫 에스크 질문은 자기소개다.",a:true},
  {q:"우리 밴드 장르당 인원 제한은 2명이다.",a:false},
  {q:"우리 밴드 미캐신자들은 썰매에 타고 있다.",a:true}],
  gift:{title:"크리스마스 오너먼트 3종",random:3}},
 21:{type:"tower",title:"50:50 타워"},
 22:{type:"sub",title:"주관식 퀴즈쇼",intro:"오, 친구 어서오세요. 크리스마스 공간의 느낌이라니 좋지 않나요? 지금부터 제가 내는 퀴즈를 맞추시면 선물을 드리지요!",gift:{title:"크리스마스 오너먼트 2종",random:2},qs:[
  {q:"우리 밴드 에스크 앨범 이름은?",ok:["dearsanta"]},
  {q:"크리스마스(Christmas)의 라틴어 뜻은?",ok:["그리스도의미사","그리스도미사","christmass","christsmass"]},
  {q:"우리 밴드 피드 앨범 이름은?",ok:["santatellme"]}]},
 23:{type:"jump",title:"산타 점프",gift:{title:"크리스마스 오너먼트 2종",random:2}},
 24:{type:"match",title:"카드 짝맞추기",gift:{title:"크리스마스 오너먼트 2종",random:2}},
 25:{type:"gift",emoji:"🎄",title:"메리 크리스마스🎅",text:"즐거운 성탄절 되세요.\n남은 한 해도 잘 보내고, 27일까지 잘 부탁해요~☃️"}
};
