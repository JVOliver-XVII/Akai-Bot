// Arquivo: commands/editpersonagem.js (VERSÃO CORRIGIDA)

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
const { getAllPersonagens, updatePersonagem } = require("../database/db");

module.exports = {
    data: new SlashCommandBuilder()
        .setName('editpersonagem')
        .setDescription('Lista e permite editar um personagem de forma interativa.')
        .setDefaultMemberPermissions(PermissionFlagsBits.Administrator),

    async execute(interaction) {
        await interaction.deferReply({ ephemeral: true });

        const resultado = getAllPersonagens();
        if (!resultado.success || resultado.data.length === 0) {
            return interaction.editReply({ content: 'Não há personagens cadastrados para editar.' });
        }

        const personagensPorClasse = resultado.data.reduce((acc, p) => {
            const classe = p.classe || 'Sem Classe';
            if (!acc[classe]) acc[classe] = [];
            acc[classe].push(`\`${p.id}\` - ${p.nome}`);
            return acc;
        }, {});

        const embed = new EmbedBuilder()
            .setColor('#000001')
            .setTitle('Lista de Personagens para Edição')
            .setDescription('Clique no botão abaixo para abrir o formulário de edição. Você precisará do ID do personagem.');

        for (const classe in personagensPorClasse) {
            embed.addFields({ name: `Classe: ${classe}`, value: personagensPorClasse[classe].join('\n') });
        }

        const editButton = new ButtonBuilder()
            .setCustomId('show_edit_modal_button')
            .setLabel('Abrir Formulário de Edição')
            .setStyle(ButtonStyle.Primary);

        const row = new ActionRowBuilder().addComponents(editButton);

        const response = await interaction.editReply({ embeds: [embed], components: [row] });

        const collector = response.createMessageComponentCollector({ componentType: ComponentType.Button, time: 60000 });

        collector.on('collect', async i => {
            if (i.user.id !== interaction.user.id) {
                return i.reply({ content: 'Você não pode usar este botão.', ephemeral: true });
            }

            const editModal = new ModalBuilder()
                .setCustomId('edit_personagem_modal')
                .setTitle('Editar Personagem');

            // --- LABELS CORRIGIDOS (MAIS CURTOS) ---
            const idInput = new TextInputBuilder()
                .setCustomId('id_input')
                .setLabel("ID do personagem a ser editado") // 30 caracteres
                .setStyle(TextInputStyle.Short)
                .setRequired(true);

            const nomeInput = new TextInputBuilder()
                .setCustomId('nome')
                .setLabel("Novo Nome (opcional)") // 21 caracteres
                .setStyle(TextInputStyle.Short)
                .setRequired(false);

            const classeInput = new TextInputBuilder()
                .setCustomId('classe')
                .setLabel("Nova Classe (opcional)") // 23 caracteres
                .setStyle(TextInputStyle.Short)
                .setRequired(false);

            const hpInput = new TextInputBuilder()
                .setCustomId('hp')
                .setLabel("Novo HP (opcional)") // 19 caracteres
                .setStyle(TextInputStyle.Short)
                .setRequired(false);

            const atkInput = new TextInputBuilder()
                .setCustomId('atk')
                .setLabel("Novo Ataque (opcional)") // 24 caracteres
                .setStyle(TextInputStyle.Short)
                .setRequired(false);

            // --- Corrigindo o erro de digitação e adicionando os componentes ---
            editModal.addComponents(
                new ActionRowBuilder().addComponents(idInput),
                new ActionRowBuilder().addComponents(nomeInput),
                new ActionRowBuilder().addComponents(classeInput),
                new ActionRowBuilder().addComponents(hpInput),
                new ActionRowBuilder().addComponents(atkInput)
            );
            
            await i.showModal(editModal);

            try {
                const modalSubmit = await i.awaitModalSubmit({ time: 120000 });

                const id = parseInt(modalSubmit.fields.getTextInputValue('id_input'));
                if (isNaN(id)) {
                    return modalSubmit.reply({ content: 'O ID fornecido não é um número válido.', ephemeral: true });
                }

                const updatedData = {};
                const nome = modalSubmit.fields.getTextInputValue('nome');
                if (nome) updatedData.nome = nome;

                const classe = modalSubmit.fields.getTextInputValue('classe');
                if (classe) updatedData.classe = classe;

                const hp = modalSubmit.fields.getTextInputValue('hp');
                if (hp) {
                    updatedData.hp = parseInt(hp);
                    if (isNaN(updatedData.hp)) return modalSubmit.reply({ content: 'O valor de HP deve ser um número.', ephemeral: true });
                }

                const atk = modalSubmit.fields.getTextInputValue('atk');
                if (atk) {
                    updatedData.atk = parseInt(atk);
                    if (isNaN(updatedData.atk)) return modalSubmit.reply({ content: 'O valor de Ataque deve ser um número.', ephemeral: true });
                }
                
                if (Object.keys(updatedData).length === 0) {
                    return modalSubmit.reply({ content: 'Nenhum campo foi preenchido para alteração. Nenhuma ação foi tomada.', ephemeral: true });
                }

                const updateResult = updatePersonagem(id, updatedData);

                if (updateResult.success) {
                    await modalSubmit.reply({ content: `Personagem com ID **${id}** foi atualizado com sucesso!`, ephemeral: true });
                } else {
                    await modalSubmit.reply({ content: `Erro ao atualizar: ${updateResult.message}`, ephemeral: true });
                }

                collector.stop();

            } catch (err) {
                console.log('O usuário não interagiu a tempo ou ocorreu um erro no modal de edição.', err);
            }
        });

        collector.on('end', () => {
            editButton.setDisabled(true);
            interaction.editReply({ components: [row] });
        });
    }
};