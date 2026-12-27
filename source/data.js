const R={
 loup:{n:'Loup-Garou',s:'Les loups-garous',d:'Chaque nuit, dévore un villageois avec ta meute. Le jour, fais-toi passer pour innocent.',i:'M4 3l4 4h8l4-4v9l-3 4-3 5h-4l-3-5-3-4zM8.5 11.5l2 1M15.500 11.500l-2 1M11 17h2'},
 voyante:{n:'Voyante',s:'La Voyante',d:'Chaque nuit, découvre le rôle d’un joueur.',i:'M2 12s4-6.500 10-6.500S22 12 22 12s-4 6.500-10 6.500S2 12 2 12zM12 9a3 3 0 100 6 3 3 0 000-6'},
 sorciere:{n:'Sorcière',s:'La Sorcière',d:'Une potion pour sauver la victime des loups, une potion pour tuer. Une seule fois chacune.',i:'M9 3h6M10 3v6l-5 9a2 2 0 002 3h10a2 2 0 002-3l-5-9V3M7.500 14h9'},
 chasseur:{n:'Chasseur',s:'Le Chasseur',d:'Quand tu meurs, tu peux emporter quelqu’un avec toi.',i:'M12 5a7 7 0 100 14 7 7 0 000-14M12 2v6M12 16v6M2 12h6M16 12h6'},
 cupidon:{n:'Cupidon',s:'Cupidon',d:'La première nuit, désigne deux amoureux. Si l’un meurt, l’autre aussi.',i:'M12 20S3 14.500 3 8.500A4.500 4.500 0 0112 7a4.500 4.500 0 019 1.500C21 14.500 12 20 12 20z'},
 petitefille:{n:'Petite Fille',s:'La Petite Fille',d:'Tu peux entrouvrir les yeux pendant le tour des loups. Ne te fais pas prendre !',i:'M3 11c3 4 6 5 9 5s6-1 9-5M5 14l-2 2M9 16l-1 3M15 16l1 3M19 14l2 2M12 11a1.500 1.500 0 100 3 1.500 1.500 0 000-3'},
 voleur:{n:'Voleur',s:'Le Voleur',d:'La première nuit, tu peux échanger ta carte avec une des deux cartes du milieu.',i:'M2 9c4-2 16-2 20 0 0 5-2 7-5 7-2 0-3-2-5-2s-3 2-5 2c-3 0-5-2-5-7zM6.500 11h3M14.500 11h3'},
 salvateur:{n:'Salvateur',s:'Le Salvateur',d:'Chaque nuit, protège quelqu’un des loups. Jamais la même personne deux nuits de suite.',i:'M12 2l8 3v6c0 5-3.500 9-8 11-4.500-2-8-6-8-11V5zM12 7v9M8 11h8'},
 ancien:{n:'Ancien',s:'L’Ancien',d:'Tu survis à la première attaque des loups. Si le village te tue, les villageois perdent leurs pouvoirs.',i:'M6 3h12M6 21h12M7 3c0 5 10 13 10 18M17 3c0 5-10 13-10 18'},
 villageois:{n:'Villageois',s:'Les Villageois',d:'Pas de pouvoir, sauf ta parole. Trouve les loups.',i:'M3 11l9-8 9 8M5 10v11h14V10M10 21v-6h4v6'}
};
const V={
 nuit:'La nuit tombe sur le village. Tout le monde ferme les yeux.',
 voleur_on:'Le Voleur se réveille, et regarde les deux cartes du milieu.',voleur_off:'Le Voleur se rendort.',
 cupidon_on:'Cupidon se réveille, et désigne deux amoureux.',cupidon_off:'Cupidon se rendort.',
 tour:'Tout le monde ouvre les yeux, et regarde son téléphone en cachette. Êtes-vous amoureux ?',
 renuit:'Refermez tous les yeux. La nuit continue.',
 voyante_on:'La Voyante se réveille, et choisit un joueur à sonder.',voyante_off:'La Voyante se rendort.',
 salvateur_on:'Le Salvateur se réveille, et choisit qui protéger.',salvateur_off:'Le Salvateur se rendort.',
 loup_on:'Les loups-garous se réveillent, se reconnaissent, et choisissent leur victime.',loup_off:'Les loups-garous, repus, se rendorment.',
 sorciere_on:'La Sorcière se réveille. Va-t-elle utiliser ses potions ?',sorciere_off:'La Sorcière se rendort.',
 aube0:'Le jour se lève. Le village se réveille. Cette nuit, personne n’est mort.',
 aube1:'Le jour se lève. Le village se réveille, sauf une personne.',
 aube2:'Le jour se lève. Le village se réveille, et découvre plusieurs morts.',
 capitaine:'Le village doit élire son capitaine. Votez sur votre téléphone.',
 debat:'Le débat est ouvert.',vote:'Le débat est terminé. Votez sur votre téléphone.',
 egalite:'Égalité ! Le capitaine doit trancher.',heritier:'Le capitaine est mort. Il choisit son successeur.',
 chasseur:'Dans son dernier souffle, le Chasseur peut emporter quelqu’un avec lui.',
 fin_village:'Le dernier loup est mort. Le village a gagné !',fin_loups:'Il ne reste plus que des loups. Les loups-garous ont gagné !',
 fin_amoureux:'Seuls au monde. Les amoureux ont gagné !',fin_personne:'Tout le monde est mort. Personne ne gagne.'
};
