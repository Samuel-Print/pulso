const {VERSION, TERMINOS, POLITICA_DATOS} = require('./legal.content');

// This returns the legal texts before the user registers.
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