// The florist's cutting book. Paper runs from left fold to right fold,
// then the facing and the lining. The hands belong to the design alone.
function edition(id, pattern, description, paper, ribbon, gloves, bow, skirt) {
  const [reach,rise,width,drop,bias] = bow;
  const [hem,flare,flutes,pleat] = skirt;
  const [cloth,coat,cuff,trim] = gloves;
  const [silk,highlight,cord,jewel] = ribbon;
  return { id,pattern,description,paper,cloth,coat,cuff,trim,silk,highlight,cord,jewel,
    reach,rise,width,drop,bias,hem,flare,flutes,pleat };
}

const editions = {
  signature: edition('signature',0,
    'eucalyptus, ivory cosmos and baby’s breath in emerald paper with a copper bow',
    ['#29726b','#195455','#f5d4c1','#fbe3ca'],
    ['#efa478','#ffc191','#e5b565','#f5d4c1'],
    ['#f0dabf','#143f40','#143f40','#e5b565'],
    [.66,.31,1,1.05,.13], [1.0,.314,7,1]),

  rose: edition('rose',1,
    'a crescent of spray roses and ivy in wine velvet with a pearl-pink double bow',
    ['#9d304d','#631937','#f2b4ae','#ffdfca'],
    ['#ffb4b9','#ffddcc','#edb470','#990834'],
    ['#dfa4af','#5e132d','#9a3855','#ffe2b3'],
    [.735,.37,1.26,.95,.08], [.86,.42,12,.76]),

  sunflower: edition('sunflower',2,
    'golden wheat, cornflowers and daisies in a kraft parcel tied with blue ribbon and raffia',
    ['#efbc75','#c58a4b','#f9e1a7','#fff3d6'],
    ['#285d9c','#5689c4','#ffe0a0','#863716'],
    ['#ce8246','#255577','#8ab1b8','#f9ce75'],
    [.63,.24,.86,.74,-.08], [.49,.305,6,.41]),

  lily: edition('lily',3,
    'towering sword leaves, orchid sprays and lily buds in midnight paper with a flame-orange sash',
    ['#1b6570','#103348','#b85c27','#ffa762'],
    ['#f17936','#ffaf58','#ffd292','#037771'],
    ['#28455a','#09202f','#b65924','#ffbd62'],
    [.79,.295,.76,.92,.146], [.97,.2,5,.2]),

  dahlia: edition('dahlia',4,
    'ball dahlias, amaranth and plum foliage in a fluted violet collar with a coral rosette',
    ['#8f548f','#582867','#eda5ae','#f4c7af'],
    ['#fc7980','#ffa78e','#ffbe7d','#c84477'],
    ['#bd93cd','#502050','#8c406b','#f6b47c'],
    [.625,.39,1.38,.972,-.104], [.95,.49,16,1.55]),

  cornflower: edition('cornflower',5,
    'lavender, chamomile and wild oats in a linen fan with narrow blue streamers',
    ['#bbd6e6','#83abce','#fffbea','#f6f9f7'],
    ['#3451b5','#678be8','#f4f7ff','#4b6dd8'],
    ['#87b7df','#2f477b','#f3f0de','#c2d6ff'],
    [.71,.27,.58,.936,.116], [.79,.26,13,.86]),

  poppy: edition('poppy',6,
    'seed heads, grasses and field daisies in a folded ivory envelope with a crimson bow',
    ['#fee9cd','#e7d1b2','#481c29','#bc2833'],
    ['#cb112b','#f7423a','#2b1526','#171124'],
    ['#372739','#211b2b','#b72c31','#f9c784'],
    [.765,.185,1.13,.83,-.27], [.61,.405,4,.45]),

  lotus: edition('lotus',7,
    'water lily pads, reeds and lotus buds in a jade petal collar with a champagne bow',
    ['#85c8a6','#358b83','#b2d7b3','#f4e3bb'],
    ['#ecc276','#fff3c8','#ffdf9d','#1e8872'],
    ['#eef1d9','#26665f','#96c2a0','#f1c679'],
    [.68,.34,.94,.84,.015], [.965,.208,8,.63]),

  blossom: edition('blossom',8,
    'arching cherry branches in pleated blush paper with a braided pink cord and blossom charm',
    ['#f19fa8','#cd7186','#fee0c5','#fff2dd'],
    ['#b22c54','#f4668f','#ffe5ad','#f9a9b6'],
    ['#ffdccd','#ad4e6b','#ffe3d1','#ffe6ae'],
    [.665,.325,.58,.934,-.135], [.945,.325,9,.34]),
};

// For short parcels the cut stems show beneath the paper. For longer
// skirts the stems sit just above the shortest point of the hem.
export function stemEnd(id) {
  return ({rose:-1.531,lily:-1.502,dahlia:-1.61,lotus:-1.631,blossom:-1.562})[id] || -1.916;
}

export const house = editions.signature;
export const designFor = id => Object.hasOwn(editions,id) ? editions[id] : house;
