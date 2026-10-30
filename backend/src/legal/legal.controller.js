const {VERSION, TERMINOS, POLITICA_DATOS} = require('./legal.content');

//con esto devolvemos los textos legales, esto viene antes de registrarse.
const getLegal = (req, res) => {
    return res.status(200).json({
        version: VERSION,
        terminos: TERMINOS,
        politicaDatos: POLITICA_DATOS
    });
}
module.exports ={
    getLegal
}
