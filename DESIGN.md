# Tá On? · Direção de arte

## Uma estação na serra

A capa é um pôster de duas tintas. A torre atravessa um disco vermelho, os cabos conduzem o olhar pela serra e a cidade aparece em planos de retícula. As coordenadas de São Paulo são uma referência gráfica à região em destaque. A ilustração é fictícia e não indica a localização física dos servidores.

No celular, a paisagem desce para abrir espaço para o título. Em telas largas, a composição continua à direita e a leitura segue em duas colunas. O Brasil ocupa o bloco de carvão. As demais regiões formam um índice com silhuetas geográficas estilizadas e comunicados expansíveis.

## Papel, tinta e sinal

| Aplicação | Cor | Código |
| --- | --- | --- |
| Papel | Osso | `#F1EDE2` |
| Texto e fundo do destaque | Carvão | `#191A19` |
| Título grande e marcas de registro | Vermelho-sinal | `#E63D22` |
| Operando | Verde ácido | `#A6E964` |
| Manutenção agendada | Amarelo claro | `#F6D880` |
| Em manutenção | Laranja | `#FF9C42` |
| Incidente informativo | Azul claro | `#8FD5F5` |
| Aviso | Âmbar | `#FFC039` |
| Crítico | Coral | `#FF624A` |
| Sem dados | Cinza | `#CDCAC2` |

Os selos usam texto escuro, ícone e nome do estado. O vermelho do título fica reservado para letras grandes e grafismos. Os contornos de foco são azuis sobre o papel e amarelos sobre o carvão.

## Tipografia e desenho

Anton dá peso à manchete inclinada e aos títulos. Space Grotesk compõe as mensagens da Riot. JetBrains Mono organiza siglas, datas e controles. O Next hospeda as três famílias com `next/font/google`.

A paisagem em `public/estacao.svg` reúne treliças, árvores, pratos de antena e prédios desenhados com caminhos e padrões. O ruído de `public/grao.svg` simula a textura do papel. A imagem de compartilhamento combina a mesma paisagem com letras vetoriais próprias em `src/app/opengraph-image.tsx`.

Em `src/components/status-art.tsx`, a antena emite ondas quando a região opera, o relógio marca uma manutenção futura e a engrenagem indica trabalho em curso. O triângulo de incidente sofre deslocamentos maiores conforme a gravidade. A estática indica ausência de dados. A preferência por movimento reduzido desativa pulsos, rotações e transições.
