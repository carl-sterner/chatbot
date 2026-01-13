const express = require('express');
const mysql = require('mysql2');
const path = require('path');

const app = express();
const PORT = 3000;

app.use(express.json());
app.use(express.urlencoded({ extended: true }));
app.use(express.static('public'));

const dbConnection = mysql.createConnection({
  host: 'localhost',
  user: 'root',
  password: '',
  port: 3306
});

dbConnection.connect((err) => {
  if (err) {
    console.error('Kunde inte ansluta till MySQL:', err);
    return;
  }
  console.log('Ansluten till MySQL');
  
  dbConnection.query('CREATE DATABASE IF NOT EXISTS chatbot_db', (err) => {
    if (err) {
      console.error('Kunde inte skapa databas:', err);
      return;
    }
    console.log('Databas skapad/finns redan');
    
    dbConnection.end();
    connectToDatabase();
  });
});

let db;
function connectToDatabase() {
  db = mysql.createConnection({
    host: 'localhost',
    user: 'root',
    password: '',
    database: 'chatbot_db',
    port: 3306
  });
  
  db.connect((err) => {
    if (err) {
      console.error('Kunde inte ansluta till chatbot_db:', err);
      return;
    }
    console.log('Ansluten till chatbot_db');
    initDatabase();
  });
}

function initDatabase() {
  const createTableQuery = `
    CREATE TABLE IF NOT EXISTS chatbot_responses (
      id INT AUTO_INCREMENT PRIMARY KEY,
      input VARCHAR(255) NOT NULL,
      output TEXT NOT NULL
    )
  `;
  
  db.query(createTableQuery, (err) => {
    if (err) {
      console.error('Fel vid skapande av tabell:', err);
      return;
    }
    console.log('Tabell skapad/finns redan');
    
    db.query('SELECT COUNT(*) as count FROM chatbot_responses', (err, results) => {
      if (err) {
        console.error('Fel vid kontroll av tabell:', err);
        return;
      }
      
      if (results[0].count === 0) {
        insertInitialData();
      }
    });
  });
}

function insertInitialData() {
  const initialData = [
    ['Hej!', 'Hej hej jag heter chatbot. hur står det till?'],
    ['Jag mår bra', 'bra att höra! Jag mår också bra'],
    ['Vad heter du?', 'Jag heter chatbot'],
    ['Hur gammal är du?', 'Jag är tidlös!'],
    ['Vad kan du göra?', 'Jag kan svara på dina frågor och ha trevliga konversationer'],
    ['Tack!', 'Varsågod! Finns det något mer jag kan hjälpa till med?'],
    ['Hej då!', 'Hej då!'],
    ['Vad är meningen med livet?', '. . . . . . . .'],
    ['Berätta ett skämt', 'Varför gick datorn till läkaren? Den hade en virus! (förlåt den var dålig)'],
    ['Hur är vädret?', 'Verkar se bra ut']
  ];
  
  const insertQuery = 'INSERT INTO chatbot_responses (input, output) VALUES ?';
  
  db.query(insertQuery, [initialData], (err) => {
    if (err) {
      console.error('Fel vid insättning av data:', err);
      return;
    }
    console.log('Initial data tillagd!');
  });
}

app.post('/chat', (req, res) => {
  const userInput = req.body.message;
  
  if (!userInput) {
    return res.json({ 
      success: false, 
      message: 'Ingen input mottagen' 
    });
  }
  
  const exactQuery = 'SELECT output FROM chatbot_responses WHERE LOWER(input) = LOWER(?)';
  
  db.query(exactQuery, [userInput], (err, results) => {
    if (err) {
      console.error('Databasfel:', err);
      return res.json({ 
        success: false, 
        message: 'Ett fel uppstod vid sökning i databasen' 
      });
    }
    
    if (results.length > 0) {
      res.json({ 
        success: true, 
        response: results[0].output 
      });
    } else {
      const partialQuery = 'SELECT output FROM chatbot_responses WHERE LOWER(input) LIKE LOWER(?) LIMIT 1';
      
      db.query(partialQuery, [`%${userInput}%`], (err, results) => {
        if (err) {
          console.error('Databasfel:', err);
          return res.json({ 
            success: false, 
            message: 'Ett fel uppstod vid sökning i databasen' 
          });
        }
        
        if (results.length > 0) {
          res.json({ 
            success: true, 
            response: results[0].output 
          });
        } else {
          res.json({ 
            success: true, 
            response: 'Förlåt, jag förstår inte vad du menar. Kan du formulera om?' 
          });
        }
      });
    }
  });
});

app.get('/', (req, res) => {
  res.sendFile(path.join(__dirname, 'public', 'index.html'));
});

app.listen(PORT, () => {
  console.log(`Servern körs på http://localhost:${PORT}`);
});