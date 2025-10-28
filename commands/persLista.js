// Arquivo: commands/persLista.js (VERSÃO CORRIGIDA)

const { SlashCommandBuilder, EmbedBuilder } = require("discord.js");
const { getAllPersonagens } = require("../database/db"); // Usando o banco de dados

module.exports = {
    data: new SlashCommandBuilder()
        .setName('listapersonagens')
        .setDescription('Mostra uma lista de todos os personagens e seus IDs, organizados por classe.'),

    async execute(interaction) {
        await interaction.deferReply();

        const resultado = getAllPersonagens();

        if (!resultado.success) {
            return interaction.editReply({ content: `Ocorreu um erro ao buscar os personagens: ${resultado.message}` });
        }

        if (resultado.data.length === 0) {
            return interaction.editReply({ content: 'Não há nenhum personagem cadastrado no banco de dados.' });
        }

        // Agrupando personagens por classe
        const personagensPorClasse = resultado.data.reduce((acc, personagem) => {
            const classe = personagem.classe || 'Sem Classe';
            if (!acc[classe]) {
                acc[classe] = [];
            }
            // Adiciona a linha formatada ao grupo da classe correspondente
            acc[classe].push(`\`${personagem.id}\` - ${personagem.nome}`);
            return acc;
        }, {});

        const embed = new EmbedBuilder()
            .setColor('#000000ff') // Uma cor neutra para listas
            .setTitle('Lista de Todos os Personagens')
            .setDescription('Abaixo estão todos os personagens registrados no banco de dados.')
            .setTimestamp();

        // Adiciona um campo para cada classe, com a lista de personagens
        for (const classe in personagensPorClasse) {
            embed.addFields({
                name: `Classe: ${classe}`,
                value: personagensPorClasse[classe].join('\n'),
                inline: false
            });
        }

        await interaction.editReply({ embeds: [embed] });
    }
};