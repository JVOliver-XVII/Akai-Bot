// Arquivo: commands/deletepersonagem.js

const { 
    SlashCommandBuilder, 
    PermissionFlagsBits, 
    EmbedBuilder,
    ActionRowBuilder,
    ButtonBuilder,
    ButtonStyle,
    ModalBuilder,
    TextInputBuilder,
    TextInputStyle,
    ComponentType
} = require("discord.js");
const { deletePersonagem, getAllPersonagens } = require("../database/db");

module.exports = {
    data: new SlashCommandBuilder()
        .setName('deletepersonagem')
        .setDescription('Lista personagens e permite apagar um por ID de forma interativa.')
        .setDefaultMemberPermissions(PermissionFlagsBits.Administrator),

    async execute(interaction) {
        await interaction.deferReply({ ephemeral: true });

        const resultado = getAllPersonagens();

        if (!resultado.success) {
            return interaction.editReply({ content: `Erro ao buscar personagens: ${resultado.message}` });
        }

        if (resultado.data.length === 0) {
            return interaction.editReply({ content: 'Não há personagens cadastrados para apagar.' });
        }

        const personagensPorClasse = resultado.data.reduce((acc, personagem) => {
            const classe = personagem.classe || 'Sem Classe';
            if (!acc[classe]) {
                acc[classe] = [];
            }
            acc[classe].push(`\`${personagem.id}\` - ${personagem.nome}`);
            return acc;
        }, {});

        const embed = new EmbedBuilder()
            .setColor('#000001')
            .setTitle('Lista de Personagens')
            .setDescription('Clique no botão abaixo para abrir o formulário e apagar um personagem pelo ID.')
            .setTimestamp();

        for (const classe in personagensPorClasse) {
            embed.addFields({
                name: `Classe: ${classe}`,
                value: personagensPorClasse[classe].join('\n'),
                inline: false
            });
        }


        const deleteButton = new ButtonBuilder()
            .setCustomId('delete_personagem_button')
            .setLabel('Apagar Personagem por ID')
            .setStyle(ButtonStyle.Danger); 

        const row = new ActionRowBuilder().addComponents(deleteButton);

        const response = await interaction.editReply({ 
            embeds: [embed],
            components: [row] 
        });

        const collector = response.createMessageComponentCollector({
            componentType: ComponentType.Button,
            time: 60000 
        });

        collector.on('collect', async i => {

            if (i.user.id !== interaction.user.id) {
                return i.reply({ content: 'Você não pode usar este botão.', ephemeral: false });
            }

            const modal = new ModalBuilder()
                .setCustomId('delete_modal')
                .setTitle('Apagar Personagem');

            const idInput = new TextInputBuilder()
                .setCustomId('id_input')
                .setLabel("Digite o ID do personagem a ser apagado")
                .setStyle(TextInputStyle.Short) 
                .setRequired(true);

            const firstActionRow = new ActionRowBuilder().addComponents(idInput);
            modal.addComponents(firstActionRow);

        
            await i.showModal(modal);

            try {
                const modalInteraction = await i.awaitModalSubmit({ time: 30000 });
                const id = parseInt(modalInteraction.fields.getTextInputValue('id_input'));

                if (isNaN(id)) {
                    return modalInteraction.reply({ content: 'O ID fornecido não é um número válido.', ephemeral: false });
                }

                const deleteResult = deletePersonagem(id);

                if (deleteResult.success) {
                    await modalInteraction.reply({ content: `Personagem com ID **${id}** apagado com sucesso!`, ephemeral: false });
                } else {
                    await modalInteraction.reply({ content: `Erro: ${deleteResult.message}`, ephemeral: false });
                }
                
                collector.stop();

            } catch (err) {
                console.log('Usuário não preencheu o modal a tempo.');
            }
        });

        collector.on('end', collected => {
            deleteButton.setDisabled(true);
            interaction.editReply({ components: [row] });
        });
    }
};