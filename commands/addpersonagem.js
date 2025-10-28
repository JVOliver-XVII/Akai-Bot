const { SlashCommandBuilder, PermissionFlagsBits } = require("discord.js");
const { addPersonagem } = require("../database/db");

const cargo_permitido = "Creator";

module.exports = {
  data: new SlashCommandBuilder()
    .setName("addpersonagem")
    .setDescription("Adiciona um novo personagem ao banco de dados.")
    .setDefaultMemberPermissions(PermissionFlagsBits.Administrator) // Apenas admins podem ver por padrão
    .addStringOption((o) =>
      o
        .setName("nome")
        .setDescription("Nome do personagem (deve ser único)")
        .setRequired(true)
    )
    .addStringOption((o) =>
      o
        .setName("classe")
        .setDescription("Classe do personagem")
        .setRequired(true)
    )
    .addIntegerOption((o) =>
      o.setName("hp").setDescription("Pontos de vida").setRequired(true)
    )
    .addIntegerOption((o) =>
      o.setName("ataque").setDescription("Pontos de ataque").setRequired(true)
    )
    .addIntegerOption((o) =>
      o.setName("defesa").setDescription("Pontos de defesa").setRequired(true)
    )
    .addIntegerOption((o) =>
      o.setName("mana").setDescription("Pontos de mana").setRequired(true)
    )
    .addStringOption((o) =>
      o
        .setName("imagem_card")
        .setDescription("URL da imagem do card")
        .setRequired(true)
    )
    .addStringOption((o) =>
      o
        .setName("descricao")
        .setDescription("Descrição do personagem")
        .setRequired(true)
    )
    .addStringOption((o) =>
      o
        .setName("imagem_raridade")
        .setDescription("URL da imagem da raridade")
        .setRequired(false)
    )
    .addStringOption((o) =>
      o
        .setName("texto_raridade")
        .setDescription("Texto da raridade (ex: Comum, Raro)")
        .setRequired(false)
    )
    .addStringOption((o) =>
      o
        .setName("cor_raridade")
        .setDescription("Cor da raridade (código HEX, ex: #FFFFFF)")
        .setRequired(false)
    ),

  async execute(interaction) {

    const member = interaction.member;
    const temCargoCreate = member.roles.cache.some(
      (role) => role.name === cargo_permitido
    );
    const temPermissaoAdmin = member.permissions.has(
      PermissionFlagsBits.Administrator
    );

    if (!temPermissaoAdmin && !temCargoCreate) {
      return interaction.reply({
        content: "Você não tem permissão para usar este comando.",
        ephemeral: true,
      });
    }

    await interaction.deferReply({ ephemeral: false });


    const personagem = {
      nome: interaction.options.getString("nome"),
      classe: interaction.options.getString("classe"),
      hp: interaction.options.getInteger("hp"),
      atk: interaction.options.getInteger("ataque"), 
      def: interaction.options.getInteger("defesa"), 
      mana: interaction.options.getInteger("mana"),
      card_pic_url: interaction.options.getString("imagem_card"),
      descricao: interaction.options.getString("descricao"),

      raridade_pic_url:
        interaction.options.getString("imagem_raridade") || null,
      raridade_text: interaction.options.getString("texto_raridade") || null,
      raridade_color: interaction.options.getString("cor_raridade") || null,
    };


    const resultado = addPersonagem(personagem);


    if (resultado.success) {
      await interaction.editReply({
        content: `O personagem **${personagem.nome}** foi adicionado ao banco de dados com sucesso! (ID: ${resultado.id})`,
      });
    } else {

      if (resultado.message.includes("UNIQUE constraint failed")) {
        await interaction.editReply({
          content: `Erro: Já existe um personagem com o nome **${personagem.nome}**. O nome deve ser único.`,
        });
      } else {

        await interaction.editReply({
          content: `Ocorreu um erro ao adicionar o personagem: ${resultado.message}`,
        });
      }
    }
  },
};
