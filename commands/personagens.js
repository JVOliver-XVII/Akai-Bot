const { SlashCommandBuilder, EmbedBuilder } = require('discord.js');
const { getAllPersonagens, getPersonagemByNome, getPersonagemById, getHabilidadesByPersonagemId } = require('../database/db');

module.exports = {
    data: new SlashCommandBuilder()
        .setName('personagem')
        .setDescription('Mostra a ficha de um personagem (busque por nome ou ID).')
        .addStringOption(option =>
            option.setName('nome')
                .setDescription('O nome do personagem que você quer ver.')
                .setRequired(false)
                .setAutocomplete(true))

        .addIntegerOption(option =>
            option.setName('id')
                .setDescription('O ID do personagem que você quer ver.')
                .setRequired(false)),

    async autocomplete(interaction) {
        const focusedValue = interaction.options.getFocused();
        const resultado = getAllPersonagens();
        if (!resultado.success) return;

        const filtered = resultado.data.filter(choice => 
            choice.nome.toLowerCase().startsWith(focusedValue.toLowerCase())
        );
        
        const options = filtered.slice(0, 25);
        await interaction.respond(
            options.map(choice => ({ name: choice.nome, value: choice.nome })),
        );
    },

    async execute(interaction) {
        const nome = interaction.options.getString('nome');
        const id = interaction.options.getInteger('id');

        if (!nome && !id) {
            return interaction.reply({ content: 'Você precisa fornecer um nome ou um ID para buscar o personagem.', ephemeral: true });
        }
        if (nome && id) {
            return interaction.reply({ content: 'Por favor, forneça apenas o nome ou o ID, não ambos.', ephemeral: true });
        }

        await interaction.deferReply();

        let resultadoPersonagem;

        if (id) {
            resultadoPersonagem = getPersonagemById(id);
        } else {
            resultadoPersonagem = getPersonagemByNome(nome);
        }

        if (!resultadoPersonagem.success) {
            const termoBusca = id ? `ID ${id}` : `nome ${nome}`;
            return interaction.editReply({ content: `Não foi possível encontrar um personagem com o ${termoBusca}.` });
        }

        const p = resultadoPersonagem.data;

        const resultadoHabilidades = getHabilidadesByPersonagemId(p.id);
        if (!resultadoHabilidades.success) {
            console.error(`Erro ao buscar habilidades para o personagem ID ${p.id}: ${resultadoHabilidades.message}`);
        }
        const habilidades = resultadoHabilidades.data || [];

        const embed = new EmbedBuilder()
            .setColor(p.raridade_color || '#FFFFFF')
            .setTitle(p.nome)
            .setDescription(p.descricao || 'Sem descrição.')
            .setThumbnail(p.raridade_pic_url)
            .setImage(p.card_pic_url)
            .addFields(
                { name: 'Classe', value: p.classe, inline: true },
                { name: 'HP', value: String(p.hp), inline: true },
                { name: 'Mana', value: String(p.mana), inline: true },
                { name: 'Ataque', value: String(p.atk), inline: true },
                { name: 'Defesa', value: String(p.def), inline: true },
                { name: 'Raridade', value: p.raridade_text || 'N/A', inline: true }
            )
            .setFooter({ text: `ID do Personagem: ${p.id}` });

        if (habilidades.length > 0) {
            const habilidadesPorTipo = habilidades.reduce((acc, hab) => {
                const tipo = hab.tipo.charAt(0).toUpperCase() + hab.tipo.slice(1);
                if (!acc[tipo]) acc[tipo] = [];
                acc[tipo].push(`**${hab.nome}**: ${hab.descricao || 'Sem descrição.'} (Custo: ${hab.custo_mana}, Dano: ${hab.dano_base})`);
                return acc;
            }, {});

            for (const tipo in habilidadesPorTipo) {
                embed.addFields({
                    name: `Habilidades (${tipo})`,
                    value: habilidadesPorTipo[tipo].join('\n\n'),
                    inline: false
                });
            }
        } else {
            embed.addFields({ name: 'Habilidades', value: 'Este personagem não possui habilidades registradas.' });
        }

        await interaction.editReply({ embeds: [embed] });
    },
};