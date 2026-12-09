import express from 'express';
import mysql from 'mysql2/promise';

const app = express();

app.set('view engine', 'ejs');
app.use(express.static('public'));

//for Express to get values using POST method
app.use(express.urlencoded({ extended: true }));

//setting up database connection pool
const pool = mysql.createPool({
    host: "pk1l4ihepirw9fob.cbetxkdyhwsb.us-east-1.rds.amazonaws.com",
    user: "uu4zi8irflxdsoua",
    password: "yj2ecq3fntac8237",
    database: "at90fcy4ole0m80o",
    connectionLimit: 10,
    waitForConnections: true
});

async function getQuoteFormData() {
    const [authors] = await pool.query(
        `SELECT authorId, firstName, lastName FROM q_authors ORDER BY lastName`);
    const [categories] = await pool.query(
        `SELECT DISTINCT category FROM q_quotes ORDER BY category`);
    return { authors, categories };
}

//routes
app.get('/', (req, res) => {
    res.render('index')
});

//Display form for input Author information
app.get("/author/new", (req, res) => {
    res.render("newAuthor");
})

app.get("/authors", async function (req, res) {
    let sql = `SELECT *
            FROM q_authors
            ORDER BY lastName`;
    const [rows] = await pool.query(sql);
    res.render("authorList", { "authors": rows });
});

app.get("/author/edit", async function (req, res) {


    let authorId = req.query.authorId;


    let sql = `SELECT *,
           DATE_FORMAT(dob, '%Y-%m-%d') dobISO,
           DATE_FORMAT(dod, '%Y-%m-%d') dodISO
           FROM q_authors
           WHERE authorId = ?`;
    const [rows] = await pool.query(sql, [authorId]);
    res.render("editAuthor", { "authorInfo": rows });
});

app.get("/author/delete", async function (req, res) {
    let authorId = req.query.authorId;
    await pool.query(`DELETE FROM q_quotes WHERE authorId = ?`, [authorId]);
    await pool.query(`DELETE FROM q_authors WHERE authorId = ?`, [authorId]);
    res.redirect("/authors");
});


app.post("/author/new", async function (req, res) {
    let sql = `INSERT INTO q_authors
           (firstName, lastName, dob, dod, sex, profession, country, portrait, biography)
           VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`;
    let params = [req.body.fName, req.body.lName, req.body.birthDate,
    req.body.dod || null, req.body.sex, req.body.profession,
    req.body.country, req.body.portrait, req.body.biography];
    const [rows] = await pool.query(sql, params);
    res.render("newAuthor", { "message": "Author added!" });
});

app.post("/author/edit", async function (req, res) {
    let sql = `UPDATE q_authors
           SET firstName = ?, lastName = ?, dob = ?, dod = ?, sex = ?,
               profession = ?, country = ?, portrait = ?, biography = ?
           WHERE authorId = ?`;
    let params = [req.body.fName, req.body.lName, req.body.dob,
    req.body.dod || null, req.body.sex, req.body.profession,
    req.body.country, req.body.portrait, req.body.biography,
    req.body.authorId];
    const [rows] = await pool.query(sql, params);
    res.redirect("/authors");
});


app.get("/quote/new", async function (req, res) {
    const { authors, categories } = await getQuoteFormData();
    res.render("newQuote", { authors, categories });
});


app.post("/quote/new", async function (req, res) {
    let sql = `INSERT INTO q_quotes (quote, authorId, category, likes)
               VALUES (?, ?, ?, ?)`;
    let params = [req.body.quote, req.body.authorId,
                  req.body.category, req.body.likes || 0];
    await pool.query(sql, params);
    const { authors, categories } = await getQuoteFormData();
    res.render("newQuote", { authors, categories, "message": "Quote added!" });
});


app.get("/quotes", async function (req, res) {
    let sql = `SELECT q.quoteId, q.quote, a.firstName, a.lastName
               FROM q_quotes q
               JOIN q_authors a ON q.authorId = a.authorId
               ORDER BY q.quoteId`;
    const [rows] = await pool.query(sql);
    res.render("quoteList", { "quotes": rows });
});


app.get("/quote/edit", async function (req, res) {
    const [rows] = await pool.query(
        `SELECT * FROM q_quotes WHERE quoteId = ?`, [req.query.quoteId]);
    const { authors, categories } = await getQuoteFormData();
    res.render("editQuote", { "quoteInfo": rows[0], authors, categories });
});


app.post("/quote/edit", async function (req, res) {
    let sql = `UPDATE q_quotes
               SET quote = ?, authorId = ?, category = ?, likes = ?
               WHERE quoteId = ?`;
    let params = [req.body.quote, req.body.authorId, req.body.category,
                  req.body.likes || 0, req.body.quoteId];
    await pool.query(sql, params);
    res.redirect("/quotes");
});


app.get("/quote/delete", async function (req, res) {
    await pool.query(`DELETE FROM q_quotes WHERE quoteId = ?`, [req.query.quoteId]);
    res.redirect("/quotes");
});



app.get("/dbTest", async (req, res) => {
    try {
        const [rows] = await pool.query("SELECT CURDATE()");
        res.send(rows);
    } catch (err) {
        console.error("Database error:", err);
        res.status(500).send("Database error");
    }
});//dbTest

const PORT = process.env.PORT || 3000;
app.listen(PORT, () => {
    console.log(`Express server running on port ${PORT}`);
});