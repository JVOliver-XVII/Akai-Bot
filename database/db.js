const Database = require('better-sqlite3');
const path = require('path');
const fs = require('fs');

const dataDir = path.resolve(__dirname, '../data');
if (!fs.existsSync(dataDir)) {
    fs.mkdirSync(dataDir);
}

const db = new Database(path.join(dataDir, 'database.db'), { fileMustExist: false });

function generateRandomId() {

    return Math.floor(100000 + Math.random() * 900000);
}

function isIdUnique(id) {
    const sql = db.prepare('SELECT id FROM banco_de_personagens WHERE id = ?');
    const result = sql.get(id);
    return result === undefined;
}



function initializeDatabase() {
    console.log('Inicializando o banco de dados com ID de 6 dígitos...');

    const createTables = `
      CREATE TABLE IF NOT EXISTS banco_de_personagens (
        id INTEGER PRIMARY KEY, -- MUDANÇA: Não é mais AUTOINCREMENT
        nome TEXT NOT NULL UNIQUE,
        classe TEXT,
        hp INTEGER NOT NULL DEFAULT 1,
        atk INTEGER NOT NULL DEFAULT 0,
        def INTEGER NOT NULL DEFAULT 0,
        mana INTEGER NOT NULL DEFAULT 100,
        card_pic_url TEXT,
        descricao TEXT,
        raridade_pic_url TEXT,
        raridade_text TEXT,
        raridade_color TEXT
      );

      CREATE TABLE IF NOT EXISTS habilidades (
        habilidade_id INTEGER PRIMARY KEY AUTOINCREMENT,
        personagem_id INTEGER NOT NULL, -- MUDANÇA: Esta coluna agora referencia o ID aleatório
        tipo TEXT NOT NULL,
        nome TEXT NOT NULL,
        descricao TEXT,
        custo_mana INTEGER DEFAULT 0,
        dano_base INTEGER DEFAULT 0,
        FOREIGN KEY (personagem_id) REFERENCES banco_de_personagens(id) ON DELETE CASCADE
      );
    `;
    
    db.exec(createTables);
    console.log('Tabelas prontas.');
}
    
function addPersonagem(personagem) {

  let newId;
  do {
      newId = generateRandomId();
  } while (!isIdUnique(newId)); 

  const sql = db.prepare(`
    INSERT INTO banco_de_personagens (
      id, nome, classe, hp, atk, def, mana, card_pic_url, 
      descricao, raridade_pic_url, raridade_text, raridade_color
    ) VALUES (
      @id, @nome, @classe, @hp, @atk, @def, @mana, @card_pic_url, 
      @descricao, @raridade_pic_url, @raridade_text, @raridade_color
    )
  `);

  try {
    const personagemComId = { ...personagem, id: newId };
    const info = sql.run(personagemComId);
    
    console.log(`Personagem ${personagem.nome} adicionado com o ID: ${newId}`);
    return { success: true, id: newId };
  } catch (err) {
    console.error('Erro ao inserir personagem:', err.message);
    return { success: false, message: err.message };
  }
}

function getPersonagemById(id) {
  const sql = db.prepare('SELECT * FROM banco_de_personagens WHERE id = ?');
  try {
    const personagem = sql.get(id);
    if (personagem) {
      return { success: true, data: personagem };
    } else {
      return { success: false, message: `Nenhum personagem encontrado com o ID ${id}.` };
    }
  } catch (err) {
    console.error('Erro ao buscar personagem por ID:', err.message);
    return { success: false, message: err.message };
  }
}

function updatePersonagem(id, personagemData) {
  const fields = Object.keys(personagemData);
  const setClause = fields.map(field => `${field} = @${field}`).join(', ');

  if (fields.length === 0) {
    return { success: false, message: "Nenhum dado fornecido para atualização." };
  }

  const sql = db.prepare(`UPDATE banco_de_personagens SET ${setClause} WHERE id = @id`);

  try {
    const dataToUpdate = { ...personagemData, id: id };
    const info = sql.run(dataToUpdate);

    if (info.changes > 0) {
      console.log(`Personagem com ID ${id} foi atualizado.`);
      return { success: true };
    } else {
      return { success: false, message: `Nenhum personagem encontrado com o ID ${id} para atualizar.` };
    }
  } catch (err) {
    console.error('Erro ao atualizar personagem:', err.message);
    return { success: false, message: err.message };
  }
}

function deletePersonagem(id) {
  const sql = db.prepare('DELETE FROM banco_de_personagens WHERE id = ?');
  try {
    const info = sql.run(id);
    if (info.changes === 0) {
      return { success: false, message: `Nenhum personagem encontrado com o ID "${id}".` };
    }
    console.log(`Personagem com ID ${id} foi deletado.`);
    return { success: true, changes: info.changes };
  } catch (err) {
    console.error('Erro ao deletar personagem:', err.message);
    return { success: false, message: err.message };
  }
}

function getAllPersonagens() {
  const sql = db.prepare('SELECT id, nome, classe FROM banco_de_personagens ORDER BY classe, nome');
  try {
    const personagens = sql.all();
    return { success: true, data: personagens };
  } catch (err) {
    console.error('Erro ao buscar todos os personagens:', err.message);
    return { success: false, message: err.message };
  }
}

function getPersonagemByNome(nome) {
  const sql = db.prepare('SELECT * FROM banco_de_personagens WHERE nome = ?');
  try {
    const personagem = sql.get(nome);
    if (personagem) {
      return { success: true, data: personagem };
    } else {
      return { success: false, message: `Nenhum personagem encontrado com o nome "${nome}".` };
    }
  } catch (err) {
    console.error('Erro ao buscar personagem por nome:', err.message);
    return { success: false, message: err.message };
  }
}

function getHabilidadesByPersonagemId(id) {
  const sql = db.prepare('SELECT tipo, nome, descricao, custo_mana, dano_base FROM habilidades WHERE personagem_id = ? ORDER BY tipo');
  try {
    const habilidades = sql.all(id);
    return { success: true, data: habilidades };
  } catch (err) {
    console.error('Erro ao buscar habilidades:', err.message);
    return { success: false, message: err.message };
  }
}
module.exports = {
  initializeDatabase,
  addPersonagem,
  deletePersonagem,
  getAllPersonagens,
  getPersonagemById,
  updatePersonagem,
  getPersonagemByNome,          // Esta linha deve estar aqui
  getHabilidadesByPersonagemId, // E esta também
};
// Pequena descrição do que isso tudo irá fazer, como eu não aprendi 100% de SQLite e provavelmente nem 1%, eu vou dizer o que isso tudo está fazendo, a princípio ele cria uma const Database que é a conexão com o banco de dados SQLite, e depois ele cria as tabelas necessárias se elas não existirem. A função addPersonagem insere um novo personagem na tabela banco_de_personagens e retorna o ID do personagem inserido. No final, essas funções são exportadas para serem usadas em outros arquivos do projeto. Bom, acho que de forma resumida é isso, parece confuso e realmente é bastante, porém acho que é o máximo que eu consigo pensar por agora.
