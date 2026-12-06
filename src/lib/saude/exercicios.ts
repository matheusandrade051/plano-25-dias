// Catálogo de exercícios de academia (dados puros: servem no servidor e no navegador).
// Imagens: free-exercise-db (github.com/yuhonas/free-exercise-db, licença Unlicense / domínio público),
// copiadas para public/exercicios/<slug>-0.jpg e -1.jpg (posição inicial e final; alternar = animação).

export const GRUPOS = ["Peito", "Costas", "Pernas", "Glúteos", "Ombros", "Bíceps", "Tríceps", "Abdômen", "Panturrilha", "Cardio"] as const;
export type Grupo = (typeof GRUPOS)[number];

export const GRUPO_ICONE: Record<Grupo, string> = {
  Peito: "🫁",
  Costas: "🔙",
  Pernas: "🦵",
  Glúteos: "🍑",
  Ombros: "🤷",
  Bíceps: "💪",
  Tríceps: "🦾",
  Abdômen: "🧱",
  Panturrilha: "🦶",
  Cardio: "❤️",
};

export type Nivel = "iniciante" | "intermediario";

export type Exercicio = {
  slug: string;
  nome: string;
  grupo: Grupo;
  equipamento: string;
  /** Pasta no free-exercise-db (origem das imagens). */
  img: string;
  musculos: string;
  nivel: Nivel;
  /** Pontos-chave de execução. */
  dicas: string[];
  /** Exercício de membros inferiores (sobe carga em passos maiores). */
  inferior?: boolean;
  /** Medido em tempo (cardio, prancha): sem evolução de carga. */
  tempo?: boolean;
};

const E = (
  slug: string,
  nome: string,
  grupo: Grupo,
  equipamento: string,
  img: string,
  musculos: string,
  dicas: string[],
  extra: Partial<Pick<Exercicio, "nivel" | "inferior" | "tempo">> = {},
): Exercicio => ({ slug, nome, grupo, equipamento, img, musculos, dicas, nivel: extra.nivel ?? "iniciante", inferior: extra.inferior, tempo: extra.tempo });

export const EXERCICIOS: Exercicio[] = [
  // ===== Peito =====
  E("supino-reto-barra", "Supino reto com barra", "Peito", "Barra e banco", "Barbell_Bench_Press_-_Medium_Grip", "Peitoral, tríceps e ombro frontal", [
    "Escápulas juntas e para baixo, pés firmes no chão.",
    "Desça a barra controlando até a linha do peito (meio do esterno).",
    "Cotovelos a ~45–70° do tronco, nunca totalmente abertos.",
    "Use alguém para dar segurança quando a carga for alta.",
  ], { nivel: "intermediario" }),
  E("supino-reto-halteres", "Supino reto com halteres", "Peito", "Halteres e banco", "Dumbbell_Bench_Press", "Peitoral, tríceps e ombro frontal", [
    "Halteres alinhados com o peito, punhos firmes.",
    "Desça até sentir o alongamento do peito, sem dor no ombro.",
    "Suba aproximando os halteres sem bater um no outro.",
  ]),
  E("supino-inclinado-halteres", "Supino inclinado com halteres", "Peito", "Halteres e banco inclinado", "Incline_Dumbbell_Press", "Peitoral superior e ombro frontal", [
    "Banco a 30–45°: mais que isso vira exercício de ombro.",
    "Desça os halteres na linha da parte de cima do peito.",
    "Mantenha as escápulas presas no banco o tempo todo.",
  ]),
  E("supino-inclinado-barra", "Supino inclinado com barra", "Peito", "Barra e banco inclinado", "Barbell_Incline_Bench_Press_-_Medium_Grip", "Peitoral superior e ombro frontal", [
    "Banco a 30–45°, barra descendo na parte alta do peito.",
    "Não tire o quadril do banco para empurrar.",
  ], { nivel: "intermediario" }),
  E("supino-maquina", "Supino na máquina", "Peito", "Máquina", "Leverage_Chest_Press", "Peitoral, tríceps e ombro frontal", [
    "Ajuste o banco para as pegadas ficarem na linha do meio do peito.",
    "Empurre sem travar totalmente os cotovelos.",
    "Ótimo para começar ou para treinar perto da falha com segurança.",
  ]),
  E("crucifixo-maquina", "Crucifixo na máquina (peck deck)", "Peito", "Máquina", "Butterfly", "Peitoral", [
    "Cotovelos levemente flexionados e fixos durante todo o movimento.",
    "Aproxime os braços contraindo o peito; volte devagar.",
  ]),
  E("crucifixo-halteres", "Crucifixo com halteres", "Peito", "Halteres e banco", "Dumbbell_Flyes", "Peitoral", [
    "Abra os braços em arco, cotovelos levemente dobrados.",
    "Desça só até sentir o alongamento, sem forçar o ombro.",
  ]),
  E("crossover", "Crossover no cabo", "Peito", "Polia (cabo)", "Cable_Crossover", "Peitoral (parte inferior e interna)", [
    "Um pé à frente, tronco levemente inclinado.",
    "Traga as mãos em arco até se encontrarem à frente do quadril.",
  ]),
  E("flexao", "Flexão de braço", "Peito", "Peso do corpo", "Pushups", "Peitoral, tríceps e core", [
    "Corpo em linha reta da cabeça ao calcanhar (abdômen firme).",
    "Desça até o peito quase encostar no chão.",
    "Se estiver difícil, apoie os joelhos ou as mãos num banco.",
  ]),

  // ===== Costas =====
  E("puxada-frente", "Puxada frente (pulley)", "Costas", "Polia alta", "Wide-Grip_Lat_Pulldown", "Dorsal, bíceps e romboides", [
    "Peito para cima, leve inclinação do tronco para trás.",
    "Puxe a barra até a parte de cima do peito levando os cotovelos para baixo.",
    "Não balance o tronco para ajudar; volte controlando.",
  ]),
  E("puxada-triangulo", "Puxada com triângulo (pegada fechada)", "Costas", "Polia alta", "Close-Grip_Front_Lat_Pulldown", "Dorsal e bíceps", [
    "Cotovelos colados ao corpo, puxe até o peito.",
    "Sinta as escápulas descerem e se aproximarem.",
  ]),
  E("remada-baixa", "Remada baixa sentada", "Costas", "Polia baixa", "Seated_Cable_Rows", "Dorsal, romboides e trapézio médio", [
    "Coluna neutra, joelhos levemente flexionados.",
    "Puxe a pegada até o abdômen juntando as escápulas.",
    "Não jogue o tronco para trás para ganhar impulso.",
  ]),
  E("remada-curvada", "Remada curvada com barra", "Costas", "Barra", "Bent_Over_Barbell_Row", "Dorsal, romboides e lombar", [
    "Quadril para trás, tronco a ~45°, coluna reta.",
    "Puxe a barra em direção ao umbigo.",
    "Se a lombar reclamar, troque pela remada apoiada ou na máquina.",
  ], { nivel: "intermediario" }),
  E("remada-unilateral", "Remada unilateral com halter (serrote)", "Costas", "Halter e banco", "One-Arm_Dumbbell_Row", "Dorsal e romboides", [
    "Mão e joelho apoiados no banco, coluna paralela ao chão.",
    "Puxe o halter em direção ao quadril, cotovelo rente ao corpo.",
  ]),
  E("remada-maquina", "Remada na máquina", "Costas", "Máquina", "Leverage_High_Row", "Dorsal, romboides e trapézio", [
    "Peito apoiado no suporte, puxe levando os cotovelos para trás.",
    "Segure 1 segundo com as escápulas juntas.",
  ]),
  E("remada-cavalinho", "Remada cavalinho (T-bar)", "Costas", "Barra T", "T-Bar_Row_with_Handle", "Dorsal e trapézio médio", [
    "Coluna neutra e abdômen firme o tempo todo.",
    "Puxe até a pegada chegar perto do peito.",
  ], { nivel: "intermediario" }),
  E("pulldown-braco-estendido", "Pulldown com braços estendidos", "Costas", "Polia alta", "Straight-Arm_Pulldown", "Dorsal", [
    "Braços quase retos, desça a barra em arco até as coxas.",
    "Movimento vem do ombro, não do cotovelo.",
  ]),
  E("barra-fixa", "Barra fixa", "Costas", "Barra fixa", "Pullups", "Dorsal e bíceps", [
    "Comece pendurado com braços estendidos.",
    "Suba até o queixo passar da barra, sem balançar.",
    "Use o gravitron (barra assistida) ou elástico se ainda não conseguir.",
  ], { nivel: "intermediario" }),
  E("face-pull", "Face pull", "Ombros", "Polia com corda", "Face_Pull", "Deltoide posterior e manguito rotador", [
    "Polia na altura do rosto; puxe a corda em direção à testa.",
    "Abra as mãos para os lados no fim, cotovelos altos.",
    "Ótimo para a saúde do ombro: carga leve e controle.",
  ]),
  E("encolhimento", "Encolhimento com halteres", "Costas", "Halteres", "Dumbbell_Shrug", "Trapézio superior", [
    "Suba os ombros em direção às orelhas, sem girar.",
    "Segure 1 segundo em cima e desça devagar.",
  ]),

  // ===== Pernas =====
  E("agachamento-livre", "Agachamento livre com barra", "Pernas", "Barra e rack", "Barbell_Squat", "Quadríceps, glúteos e posteriores", [
    "Pés na largura dos ombros, pontas levemente para fora.",
    "Quadril para trás e para baixo, joelhos na direção dos pés.",
    "Desça até onde mantiver a coluna neutra (idealmente coxa paralela).",
    "Empurre o chão subindo com o peito aberto.",
  ], { nivel: "intermediario", inferior: true }),
  E("agachamento-goblet", "Agachamento goblet", "Pernas", "Halter ou kettlebell", "Goblet_Squat", "Quadríceps e glúteos", [
    "Segure o peso junto ao peito, cotovelos para baixo.",
    "Desça com o tronco ereto, cotovelos por dentro dos joelhos.",
    "Ótimo para aprender o padrão do agachamento.",
  ], { inferior: true }),
  E("agachamento-smith", "Agachamento no Smith", "Pernas", "Smith", "Smith_Machine_Squat", "Quadríceps e glúteos", [
    "Pés um pouco à frente da barra.",
    "Desça controlando; a máquina guia o caminho.",
  ], { inferior: true }),
  E("hack", "Agachamento hack", "Pernas", "Máquina hack", "Hack_Squat", "Quadríceps e glúteos", [
    "Costas inteiras apoiadas, pés no meio da plataforma.",
    "Desça até ~90° ou mais sem tirar o quadril do encosto.",
  ], { inferior: true }),
  E("leg-press", "Leg press 45°", "Pernas", "Máquina", "Leg_Press", "Quadríceps, glúteos e posteriores", [
    "Lombar e quadril sempre colados no encosto.",
    "Desça até ~90° de joelho sem o quadril descolar.",
    "Não trave totalmente os joelhos em cima.",
  ], { inferior: true }),
  E("cadeira-extensora", "Cadeira extensora", "Pernas", "Máquina", "Leg_Extensions", "Quadríceps", [
    "Eixo da máquina alinhado ao joelho.",
    "Estenda as pernas, segure 1 segundo e desça devagar.",
  ], { inferior: true }),
  E("mesa-flexora", "Mesa flexora", "Pernas", "Máquina", "Lying_Leg_Curls", "Posteriores de coxa", [
    "Quadril colado no banco durante todo o movimento.",
    "Traga o calcanhar em direção ao glúteo e volte controlando.",
  ], { inferior: true }),
  E("cadeira-flexora", "Cadeira flexora", "Pernas", "Máquina", "Seated_Leg_Curl", "Posteriores de coxa", [
    "Coxas presas pelo apoio, eixo alinhado ao joelho.",
    "Flexione até o fim e volte sem soltar o peso.",
  ], { inferior: true }),
  E("stiff", "Stiff com barra", "Pernas", "Barra", "Stiff-Legged_Barbell_Deadlift", "Posteriores de coxa, glúteos e lombar", [
    "Joelhos quase estendidos, desça a barra rente às pernas.",
    "Leve o quadril para trás mantendo a coluna reta.",
    "Desça só até onde não arredondar as costas.",
  ], { inferior: true }),
  E("terra-romeno", "Levantamento terra romeno", "Pernas", "Barra ou halteres", "Romanian_Deadlift", "Posteriores de coxa e glúteos", [
    "Joelhos levemente flexionados, quadril vai para trás.",
    "Barra desliza perto das coxas até o meio da canela.",
    "Suba contraindo os glúteos, sem hiperestender a lombar.",
  ], { inferior: true }),
  E("terra", "Levantamento terra", "Pernas", "Barra", "Barbell_Deadlift", "Posteriores, glúteos, lombar e costas", [
    "Barra sobre o meio do pé, canelas perto da barra.",
    "Coluna neutra e peito aberto antes de tirar do chão.",
    "Empurre o chão com as pernas; barra sobe colada ao corpo.",
    "Aprenda com carga leve e, se possível, com orientação.",
  ], { nivel: "intermediario", inferior: true }),
  E("afundo", "Afundo com halteres", "Pernas", "Halteres", "Dumbbell_Lunges", "Quadríceps e glúteos", [
    "Passo largo, desça até o joelho de trás quase tocar o chão.",
    "Tronco ereto, joelho da frente na direção do pé.",
  ], { inferior: true }),
  E("bulgaro", "Agachamento búlgaro", "Pernas", "Halteres e banco", "Split_Squat_with_Dumbbells", "Quadríceps e glúteos", [
    "Pé de trás apoiado no banco, pé da frente bem à frente.",
    "Desça na vertical; inclinar o tronco puxa mais glúteo.",
  ], { inferior: true }),
  E("subida-banco", "Subida no banco (step-up)", "Pernas", "Halteres e caixa", "Dumbbell_Step_Ups", "Quadríceps e glúteos", [
    "Suba empurrando pelo calcanhar da perna de cima.",
    "Desça devagar, sem pular.",
  ], { inferior: true }),
  E("cadeira-abdutora", "Cadeira abdutora", "Glúteos", "Máquina", "Thigh_Abductor", "Glúteo médio", [
    "Abra as pernas contra a resistência e volte devagar.",
    "Inclinar o tronco à frente pega mais glúteo.",
  ], { inferior: true }),
  E("cadeira-adutora", "Cadeira adutora", "Pernas", "Máquina", "Thigh_Adductor", "Adutores (parte interna da coxa)", [
    "Feche as pernas contra a resistência, sem impulso.",
  ], { inferior: true }),

  // ===== Glúteos =====
  E("elevacao-pelvica", "Elevação pélvica (hip thrust)", "Glúteos", "Barra e banco", "Barbell_Hip_Thrust", "Glúteos e posteriores", [
    "Escápulas apoiadas no banco, barra na dobra do quadril (use proteção).",
    "Suba até o tronco ficar paralelo ao chão, queixo para baixo.",
    "Contraia os glúteos 1 segundo em cima.",
  ], { inferior: true }),
  E("gluteo-cabo", "Glúteo no cabo (coice)", "Glúteos", "Polia baixa ou máquina", "Glute_Kickback", "Glúteo máximo", [
    "Leve a perna para trás sem arquear a lombar.",
    "Movimento curto e controlado, contração no fim.",
  ], { inferior: true }),
  E("pull-through", "Pull-through no cabo", "Glúteos", "Polia baixa com corda", "Pull_Through", "Glúteos e posteriores", [
    "De costas para a polia, corda entre as pernas.",
    "Leve o quadril para trás e estenda contraindo os glúteos.",
  ], { inferior: true }),

  // ===== Ombros =====
  E("desenvolvimento-halteres", "Desenvolvimento com halteres", "Ombros", "Halteres e banco", "Dumbbell_Shoulder_Press", "Deltoides e tríceps", [
    "Sentado com encosto, halteres na altura das orelhas.",
    "Empurre para cima sem arquear a lombar.",
  ]),
  E("desenvolvimento-maquina", "Desenvolvimento na máquina", "Ombros", "Máquina", "Machine_Shoulder_Military_Press", "Deltoides e tríceps", [
    "Pegadas na altura dos ombros, costas no encosto.",
    "Empurre sem travar os cotovelos.",
  ]),
  E("desenvolvimento-arnold", "Desenvolvimento Arnold", "Ombros", "Halteres", "Arnold_Dumbbell_Press", "Deltoides (frontal e lateral)", [
    "Comece com as palmas para você e gire enquanto empurra.",
    "Use carga menor que no desenvolvimento comum.",
  ], { nivel: "intermediario" }),
  E("elevacao-lateral", "Elevação lateral", "Ombros", "Halteres", "Side_Lateral_Raise", "Deltoide lateral", [
    "Cotovelos levemente flexionados, suba até a altura dos ombros.",
    "Lidere com os cotovelos, sem encolher o trapézio.",
    "Carga leve e controle valem mais que peso.",
  ]),
  E("elevacao-lateral-cabo", "Elevação lateral no cabo", "Ombros", "Polia baixa", "Cable_Seated_Lateral_Raise", "Deltoide lateral", [
    "Tensão constante: suba até a linha do ombro e desça devagar.",
  ]),
  E("elevacao-frontal", "Elevação frontal", "Ombros", "Halteres", "Front_Dumbbell_Raise", "Deltoide frontal", [
    "Suba até a altura dos olhos, sem balançar o tronco.",
  ]),
  E("crucifixo-inverso", "Crucifixo inverso (posterior de ombro)", "Ombros", "Máquina ou cabo", "Cable_Rear_Delt_Fly", "Deltoide posterior", [
    "Abra os braços para trás com cotovelos levemente dobrados.",
    "Não junte as escápulas demais: o alvo é o ombro posterior.",
  ]),
  E("remada-alta", "Remada alta", "Ombros", "Barra", "Upright_Barbell_Row", "Deltoides e trapézio", [
    "Pegada na largura dos ombros, suba até o meio do peito.",
    "Pare antes da altura dos ombros se sentir desconforto.",
  ], { nivel: "intermediario" }),

  // ===== Bíceps =====
  E("rosca-direta", "Rosca direta com barra", "Bíceps", "Barra (reta ou W)", "Barbell_Curl", "Bíceps", [
    "Cotovelos colados ao corpo, sem balançar o tronco.",
    "Suba até o fim e desça devagar (2–3 segundos).",
  ]),
  E("rosca-alternada", "Rosca alternada com halteres", "Bíceps", "Halteres", "Dumbbell_Bicep_Curl", "Bíceps", [
    "Gire a palma para cima enquanto sobe.",
    "Um braço de cada vez, sem impulso.",
  ]),
  E("rosca-martelo", "Rosca martelo", "Bíceps", "Halteres", "Hammer_Curls", "Braquial, braquiorradial e bíceps", [
    "Palmas viradas uma para a outra o tempo todo.",
    "Cotovelos fixos ao lado do corpo.",
  ]),
  E("rosca-scott", "Rosca Scott", "Bíceps", "Banco Scott", "Preacher_Curl", "Bíceps", [
    "Axilas apoiadas no topo do banco.",
    "Não estenda totalmente no fim com carga alta.",
  ]),
  E("rosca-concentrada", "Rosca concentrada", "Bíceps", "Halter", "Concentration_Curls", "Bíceps", [
    "Cotovelo apoiado na parte interna da coxa.",
    "Suba contraindo e desça devagar.",
  ]),
  E("rosca-corda", "Rosca martelo na corda", "Bíceps", "Polia baixa com corda", "Cable_Hammer_Curls_-_Rope_Attachment", "Braquial e bíceps", [
    "Cotovelos colados, puxe a corda até perto dos ombros.",
  ]),

  // ===== Tríceps =====
  E("triceps-corda", "Tríceps na corda (polia)", "Tríceps", "Polia alta com corda", "Triceps_Pushdown_-_Rope_Attachment", "Tríceps", [
    "Cotovelos colados ao corpo e parados.",
    "Estenda e abra a corda no fim, volte até ~90°.",
  ]),
  E("triceps-barra", "Tríceps na polia com barra", "Tríceps", "Polia alta", "Triceps_Pushdown", "Tríceps", [
    "Cotovelos fixos, estenda totalmente os braços.",
  ]),
  E("triceps-frances", "Tríceps francês com halter", "Tríceps", "Halter", "Standing_Dumbbell_Triceps_Extension", "Tríceps (cabeça longa)", [
    "Halter atrás da cabeça, cotovelos apontando para cima.",
    "Estenda sem abrir os cotovelos.",
  ]),
  E("triceps-testa", "Tríceps testa", "Tríceps", "Barra W e banco", "EZ-Bar_Skullcrusher", "Tríceps", [
    "Deitado, desça a barra em direção à testa só dobrando os cotovelos.",
    "Cotovelos apontando para cima, sem abrir.",
  ], { nivel: "intermediario" }),
  E("triceps-cabo-acima", "Tríceps acima da cabeça no cabo", "Tríceps", "Polia com corda", "Cable_Rope_Overhead_Triceps_Extension", "Tríceps (cabeça longa)", [
    "De costas para a polia, estenda os braços acima da cabeça.",
  ]),
  E("supino-fechado", "Supino fechado", "Tríceps", "Barra e banco", "Close-Grip_Barbell_Bench_Press", "Tríceps e peitoral", [
    "Mãos na largura dos ombros, cotovelos perto do corpo.",
  ], { nivel: "intermediario" }),
  E("mergulho-banco", "Mergulho no banco", "Tríceps", "Banco", "Bench_Dips", "Tríceps", [
    "Mãos no banco atrás do corpo, desça até ~90° de cotovelo.",
    "Se doer o ombro, prefira o tríceps na polia.",
  ]),
  E("paralelas", "Paralelas (mergulho)", "Tríceps", "Barras paralelas", "Dips_-_Triceps_Version", "Tríceps, peitoral e ombro", [
    "Tronco reto foca tríceps; inclinado foca peito.",
    "Use a máquina assistida se ainda não conseguir o peso do corpo.",
  ], { nivel: "intermediario" }),

  // ===== Abdômen =====
  E("prancha", "Prancha", "Abdômen", "Peso do corpo", "Plank", "Core (abdômen e lombar)", [
    "Antebraços no chão, corpo em linha reta.",
    "Contraia abdômen e glúteos; não deixe o quadril cair.",
    "Comece com 20–30 s e aumente aos poucos.",
  ], { tempo: true }),
  E("prancha-lateral", "Prancha lateral", "Abdômen", "Peso do corpo", "Side_Bridge", "Oblíquos e core", [
    "Cotovelo sob o ombro, quadril alto e alinhado.",
  ], { tempo: true }),
  E("abdominal-cabo", "Abdominal na polia (crunch)", "Abdômen", "Polia alta com corda", "Cable_Crunch", "Reto abdominal", [
    "Ajoelhado, enrole a coluna levando os cotovelos aos joelhos.",
    "O quadril fica parado: quem trabalha é o abdômen.",
  ]),
  E("abdominal-maquina", "Abdominal na máquina", "Abdômen", "Máquina", "Ab_Crunch_Machine", "Reto abdominal", [
    "Movimento curto, contraindo o abdômen, sem puxar com os braços.",
  ]),
  E("elevacao-pernas", "Elevação de pernas na barra", "Abdômen", "Barra fixa", "Hanging_Leg_Raise", "Abdômen inferior e flexores do quadril", [
    "Pendurado, suba as pernas sem balançar.",
    "Versão mais fácil: joelhos dobrados ou no apoio de cotovelos.",
  ], { nivel: "intermediario" }),
  E("dead-bug", "Dead bug", "Abdômen", "Peso do corpo", "Dead_Bug", "Core profundo", [
    "Lombar colada no chão o tempo todo.",
    "Estenda braço e perna opostos devagar e volte.",
  ]),
  E("russian-twist", "Giro russo", "Abdômen", "Peso do corpo ou anilha", "Russian_Twist", "Oblíquos", [
    "Tronco inclinado para trás, gire o tronco de um lado ao outro.",
  ]),
  E("roda-abdominal", "Roda abdominal", "Abdômen", "Roda", "Ab_Roller", "Core", [
    "Comece de joelhos e com amplitude curta.",
    "Não deixe a lombar afundar.",
  ], { nivel: "intermediario" }),

  // ===== Panturrilha =====
  E("panturrilha-pe", "Panturrilha em pé", "Panturrilha", "Máquina ou Smith", "Standing_Calf_Raises", "Gastrocnêmio", [
    "Desça o calcanhar até alongar bem, suba na ponta dos pés.",
    "Segure 1 segundo em cima.",
  ], { inferior: true }),
  E("panturrilha-sentado", "Panturrilha sentado", "Panturrilha", "Máquina", "Seated_Calf_Raise", "Sóleo", [
    "Joelhos a 90°, amplitude total.",
  ], { inferior: true }),
  E("panturrilha-leg", "Panturrilha no leg press", "Panturrilha", "Leg press", "Calf_Press_On_The_Leg_Press_Machine", "Gastrocnêmio", [
    "Só a ponta dos pés na plataforma, joelhos quase estendidos.",
  ], { inferior: true }),

  // ===== Cardio =====
  E("bike", "Bicicleta ergométrica", "Cardio", "Bike", "Bicycling_Stationary", "Cardio (baixo impacto)", [
    "Banco na altura do quadril: joelho quase estendido embaixo.",
    "Ritmo em que dá para falar frases curtas (zona 2).",
  ], { tempo: true }),
  E("eliptico", "Elíptico (transport)", "Cardio", "Elíptico", "Elliptical_Trainer", "Cardio (baixo impacto)", [
    "Postura ereta, use os braços junto.",
    "Excelente para poupar os joelhos.",
  ], { tempo: true }),
  E("esteira-inclinada", "Caminhada inclinada na esteira", "Cardio", "Esteira", "Walking_Treadmill", "Cardio e posteriores", [
    "Inclinação 8–12%, velocidade 4,5–6 km/h.",
    "Não segure no apoio: deixe os braços livres.",
  ], { tempo: true }),
  E("remo", "Remo ergométrico", "Cardio", "Remo", "Rowing_Stationary", "Cardio e corpo todo", [
    "Ordem: pernas, tronco e braços; volta no sentido inverso.",
  ], { tempo: true }),
  E("escada", "Escada (simulador)", "Cardio", "Simulador de escada", "Stairmaster", "Cardio, glúteos e pernas", [
    "Sem apoiar o peso no corrimão.",
  ], { tempo: true }),
];

const POR_SLUG = new Map(EXERCICIOS.map((e) => [e.slug, e]));

export function exercicio(slug: string): Exercicio | undefined {
  return POR_SLUG.get(slug);
}

/** Frames da animação (servidos de /public). */
export function frames(e: Pick<Exercicio, "slug">): [string, string] {
  return [`/exercicios/${e.slug}-0.jpg`, `/exercicios/${e.slug}-1.jpg`];
}

/** Busca no YouTube pelos melhores vídeos de execução (em português e em inglês). */
export function linksVideo(e: Pick<Exercicio, "nome" | "img">): { pt: string; en: string } {
  const q = (t: string) => `https://www.youtube.com/results?search_query=${encodeURIComponent(t)}`;
  return {
    pt: q(`${e.nome} execução correta`),
    en: q(`${e.img.replace(/_/g, " ").replace(/ - /g, " ")} proper form`),
  };
}
