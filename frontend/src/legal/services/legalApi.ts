import {publicRequest} from '../../auth/services/authApi';

export interface LegalSection{
    titulo: string;
    contenido: string[];
}

export interface LegalResponse{
    version: string;
    terminos: LegalSection;
    politicaDatos: LegalSection;
}

//Reads the terms and the privacy policy 
export function getLegal(){
    return publicRequest<LegalResponse>('/legal', 'GET');
}