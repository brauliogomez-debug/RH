import React, { useState, useEffect, useMemo } from 'react';
import { initializeApp } from 'firebase/app';
import { getFirestore, collection, doc, addDoc, setDoc, onSnapshot, query, orderBy, Timestamp } from 'firebase/firestore';

// --- Configuración de Firebase (IMPORTANTE: Reemplazar con tus datos) ---
const firebaseConfig = {
    apiKey: "AIzaSy...your-api-key", // Reemplaza con tu API Key
    authDomain: "your-project-id.firebaseapp.com",
    projectId: "your-project-id",
    storageBucket: "your-project-id.appspot.com",
    messagingSenderId: "your-sender-id",
    appId: "your-app-id"
};

// --- Inicialización de Firebase ---
const app = initializeApp(firebaseConfig);
const db = getFirestore(app);
const COMPANY_ID = "default-company"; // ID fijo para esta versión sin autenticación

// --- Iconos ---
const UserPlus = () => <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="h-5 w-5 mr-2"><path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2"></path><circle cx="9" cy="7" r="4"></circle><line x1="19" y1="8" x2="19" y2="14"></line><line x1="22" y1="11" x2="16" y2="11"></line></svg>;
const Mail = () => <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="h-5 w-5 mr-2"><path d="M4 4h16c1.1 0 2 .9 2 2v12c0 1.1-.9 2-2 2H4c-1.1 0-2-.9-2-2V6c0-1.1.9-2 2-2z"></path><polyline points="22,6 12,13 2,6"></polyline></svg>;
const Phone = () => <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="h-5 w-5 mr-2"><path d="M22 16.92v3a2 2 0 0 1-2.18 2 19.79 19.79 0 0 1-8.63-3.07 19.5 19.5 0 0 1-6-6 19.79 19.79 0 0 1-3.07-8.67A2 2 0 0 1 4.11 2h3a2 2 0 0 1 2 1.92 48.36 48.36 0 0 1 .38 2.22a7.93 7.93 0 0 1-.46 3.07L8.7 11.45a7.93 7.93 0 0 1-.46 3.07 48.36 48.36 0 0 1 .38 2.22A2 2 0 0 1 10.08 19h.47M15.93 14.82a4.93 4.93 0 0 1 0-7.06 4.93 4.93 0 0 1 0-7.06"></path><path d="M15.93 14.82a4.93 4.93 0 0 1 0-7.06"></path></svg>;
const Stethoscope = () => <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="h-5 w-5 mr-2"><path d="M4.8 2.3A.3.3 0 1 0 5.4 2a.3.3 0 0 0-.6.3Zm13.8 0a.3.3 0 1 0 .6-.3.3.3 0 0 0-.6.3ZM19 10a7 7 0 1 1-14 0V5a2 2 0 0 1 2-2h10a2 2 0 0 1 2 2v5Z"></path><path d="M12 10v10"></path><path d="M9 20h6"></path></svg>;
const FileText = () => <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="h-5 w-5 mr-2"><path d="M14.5 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V7.5L14.5 2z"></path><polyline points="14 2 14 8 20 8"></polyline><line x1="16" y1="13" x2="8" y2="13"></line><line x1="16" y1="17" x2="8" y2="17"></line><line x1="10" y1="9" x2="8" y2="9"></line></svg>;
const CheckCircle = () => <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="h-5 w-5 mr-2"><path d="M22 11.08V12a10 10 0 1 1-5.93-9.14"></path><polyline points="22 4 12 14.01 9 11.01"></polyline></svg>;


// --- Etapas del Proceso de Contratación ---
const STAGES = {
    'registered': 'Registrado',
    'offer-sent': 'Oferta Enviada',
    'offer-accepted': 'Oferta Aceptada',
    'medical-exams': 'Exámenes Médicos',
    'documents-requested': 'Documentos Solicitados',
    'hired': 'Contratado',
    'rejected': 'Rechazado',
};

// --- Componente Principal ---
export default function App() {
    const [candidates, setCandidates] = useState([]);
    const [loading, setLoading] = useState(true);
    const [selectedCandidate, setSelectedCandidate] = useState(null);
    const [modal, setModal] = useState(null); // null, 'new-candidate', 'send-offer', 'send-exams', 'send-docs'

    useEffect(() => {
        const candidatesQuery = query(collection(db, `companies/${COMPANY_ID}/candidates`), orderBy('createdAt', 'desc'));
        const unsubscribe = onSnapshot(candidatesQuery, (snapshot) => {
            const candidatesData = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }));
            setCandidates(candidatesData);
            setLoading(false);
        });
        return unsubscribe;
    }, []);

    const candidatesByStage = useMemo(() => {
        const grouped = {};
        Object.keys(STAGES).forEach(key => grouped[key] = []);
        candidates.forEach(c => {
            if (grouped[c.status]) {
                grouped[c.status].push(c);
            }
        });
        return grouped;
    }, [candidates]);

    const handleUpdateCandidate = async (candidateId, updates) => {
        const candidateRef = doc(db, `companies/${COMPANY_ID}/candidates`, candidateId);
        await setDoc(candidateRef, updates, { merge: true });
    };

    const addHistoryEvent = (candidate, event, details) => {
        const newHistory = [...(candidate.history || []), {
            timestamp: Timestamp.now(),
            event,
            details,
        }];
        handleUpdateCandidate(candidate.id, { history: newHistory });
    };

    const handleStatusChange = (candidate, newStatus) => {
        handleUpdateCandidate(candidate.id, { status: newStatus });
        addHistoryEvent(candidate, `Estado actualizado a: ${STAGES[newStatus]}`, `El estado del candidato fue cambiado manualmente.`);
    };

    const openModal = (modalType, candidate) => {
        setSelectedCandidate(candidate);
        setModal(modalType);
    };

    if (loading) {
        return <div className="flex items-center justify-center h-screen">Cargando plataforma...</div>;
    }

    return (
        <div className="bg-gray-100 min-h-screen font-sans">
            <header className="bg-white shadow-md p-4 flex justify-between items-center">
                <h1 className="text-2xl font-bold text-indigo-600">Plataforma de Gestión de Talento</h1>
                <button onClick={() => setModal('new-candidate')} className="flex items-center px-4 py-2 bg-indigo-600 text-white rounded-md font-semibold hover:bg-indigo-700">
                    <UserPlus /> Registrar Candidato
                </button>
            </header>
            <main className="p-4 flex space-x-4 overflow-x-auto">
                {Object.entries(STAGES).map(([key, title]) => (
                    <StageColumn
                        key={key}
                        stageKey={key}
                        title={title}
                        candidates={candidatesByStage[key]}
                        onCardClick={(candidate) => openModal('view-candidate', candidate)}
                    />
                ))}
            </main>
            {modal && <ModalContainer modal={modal} setModal={setModal} candidate={selectedCandidate} onUpdate={handleUpdateCandidate} addHistoryEvent={addHistoryEvent} onStatusChange={handleStatusChange} />}
        </div>
    );
}

// --- Componentes de la Interfaz ---
const StageColumn = ({ stageKey, title, candidates, onCardClick }) => (
    <div className="bg-gray-200 rounded-lg p-3 w-80 flex-shrink-0">
        <h2 className="font-semibold text-gray-700 mb-3 px-1">{title} ({candidates.length})</h2>
        <div className="space-y-3 h-full overflow-y-auto">
            {candidates.map(candidate => (
                <CandidateCard key={candidate.id} candidate={candidate} onClick={() => onCardClick(candidate)} />
            ))}
        </div>
    </div>
);

const CandidateCard = ({ candidate, onClick }) => (
    <div onClick={onClick} className="bg-white p-3 rounded-md shadow cursor-pointer hover:shadow-lg transition-shadow">
        <p className="font-semibold text-gray-800">{candidate.name}</p>
        <p className="text-sm text-gray-500">{candidate.cedula}</p>
    </div>
);

const ModalContainer = ({ modal, setModal, candidate, onUpdate, addHistoryEvent, onStatusChange }) => {
    const closeModal = () => setModal(null);
    const renderModalContent = () => {
        switch (modal) {
            case 'new-candidate':
                return <NewCandidateModal onClose={closeModal} />;
            case 'view-candidate':
                return <ViewCandidateModal candidate={candidate} onClose={closeModal} setModal={setModal} onStatusChange={onStatusChange} addHistoryEvent={addHistoryEvent} />;
            case 'send-offer':
                return <SendOfferModal candidate={candidate} onClose={closeModal} onUpdate={onUpdate} addHistoryEvent={addHistoryEvent} />;
            case 'send-exams':
                return <SendExamsModal candidate={candidate} onClose={closeModal} onUpdate={onUpdate} addHistoryEvent={addHistoryEvent} />;
            case 'send-docs':
                return <SendDocsModal candidate={candidate} onClose={closeModal} onUpdate={onUpdate} addHistoryEvent={addHistoryEvent} />;
            default:
                return null;
        }
    };
    return (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
            <div className="bg-white rounded-lg shadow-xl w-full max-w-2xl max-h-[90vh] flex flex-col">
                {renderModalContent()}
            </div>
        </div>
    );
};

const NewCandidateModal = ({ onClose }) => {
    const [formData, setFormData] = useState({ name: '', cedula: '', email: '', phone: '' });
    const handleChange = (e) => {
        const { name, value } = e.target;
        // Convert name to uppercase
        const finalValue = name === 'name' ? value.toUpperCase() : value;
        setFormData({ ...formData, [name]: finalValue });
    };

    const handleSubmit = async (e) => {
        e.preventDefault();
        const newCandidate = {
            ...formData,
            status: 'registered',
            createdAt: Timestamp.now(),
            history: [{
                timestamp: Timestamp.now(),
                event: 'Candidato Registrado',
                details: 'El candidato fue añadido a la plataforma.'
            }]
        };
        await addDoc(collection(db, `companies/${COMPANY_ID}/candidates`), newCandidate);
        onClose();
    };

    return (
        <>
            <h2 className="text-xl font-bold p-6 border-b">Registrar Nuevo Candidato</h2>
            <form onSubmit={handleSubmit} className="p-6 space-y-4 overflow-y-auto">
                <input name="name" placeholder="Nombre Completo" value={formData.name} onChange={handleChange} className="w-full p-2 border rounded" style={{ textTransform: 'uppercase' }} required />
                <input name="cedula" placeholder="Cédula" onChange={handleChange} className="w-full p-2 border rounded" required />
                <input name="email" type="email" placeholder="Correo Electrónico" onChange={handleChange} className="w-full p-2 border rounded" required />
                <input name="phone" placeholder="Teléfono / WhatsApp" onChange={handleChange} className="w-full p-2 border rounded" required />
                <div className="p-4 bg-gray-50 border-t flex justify-end space-x-2 -m-6 mt-6">
                    <button type="button" onClick={onClose} className="px-4 py-2 bg-gray-200 rounded">Cancelar</button>
                    <button type="submit" className="px-4 py-2 bg-indigo-600 text-white rounded">Guardar</button>
                </div>
            </form>
        </>
    );
};

const ViewCandidateModal = ({ candidate, onClose, setModal, onStatusChange, addHistoryEvent }) => {
    const handleActionClick = (modalType) => {
        onClose();
        setTimeout(() => setModal(modalType, candidate), 100);
    };

    const handleConfirmAcceptance = () => {
        if (window.confirm("¿Estás seguro de que el candidato aceptó la oferta? Esta acción no se puede deshacer.")) {
            onStatusChange(candidate, 'offer-accepted');
            addHistoryEvent(candidate, 'Oferta Aceptada', 'Se confirmó la aceptación de la oferta por parte del candidato.');
        }
    };

    return (
        <>
            <div className="p-6 border-b flex justify-between items-start">
                <div>
                    <h2 className="text-xl font-bold">{candidate.name}</h2>
                    <p className="text-gray-500">C.C. {candidate.cedula}</p>
                </div>
                <button onClick={onClose} className="text-2xl font-bold">&times;</button>
            </div>
            <div className="p-6 overflow-y-auto flex-grow">
                <div className="mb-6">
                    <label className="font-semibold">Cambiar Estado:</label>
                    <select value={candidate.status} onChange={(e) => onStatusChange(candidate, e.target.value)} className="w-full p-2 border rounded mt-1">
                        {Object.entries(STAGES).map(([key, title]) => <option key={key} value={key}>{title}</option>)}
                    </select>
                </div>
                <div className="mb-6">
                    <h3 className="font-bold mb-2">Acciones Rápidas</h3>
                    <div className="space-y-3">
                        {candidate.status === 'offer-sent' && (
                             <button onClick={handleConfirmAcceptance} className="w-full flex items-center justify-center p-3 bg-teal-500 text-white rounded hover:bg-teal-600"><CheckCircle /> Confirmar Aceptación</button>
                        )}
                        <div className="grid grid-cols-2 gap-3">
                            <button onClick={() => handleActionClick('send-offer')} className="flex items-center justify-center p-3 bg-blue-500 text-white rounded hover:bg-blue-600"><Mail /> Enviar Oferta</button>
                            <button onClick={() => handleActionClick('send-exams')} className="flex items-center justify-center p-3 bg-green-500 text-white rounded hover:bg-green-600"><Stethoscope /> Enviar a Exámenes</button>
                            <button onClick={() => handleActionClick('send-docs')} className="w-full col-span-2 flex items-center justify-center p-3 bg-yellow-500 text-white rounded hover:bg-yellow-600"><FileText /> Solicitar Documentos</button>
                        </div>
                    </div>
                </div>
                <div>
                    <h3 className="font-bold mb-2">Historial de Trazabilidad</h3>
                    <div className="border rounded p-3 space-y-3 max-h-64 overflow-y-auto bg-gray-50">
                        {candidate.history?.sort((a, b) => b.timestamp.seconds - a.timestamp.seconds).map((item, index) => (
                            <div key={index}>
                                <p className="font-semibold text-sm">{item.event}</p>
                                <p className="text-xs text-gray-500">{item.details}</p>
                                <p className="text-xs text-gray-400">{item.timestamp.toDate().toLocaleString('es-CO')}</p>
                            </div>
                        ))}
                    </div>
                </div>
            </div>
        </>
    );
};

const SendOfferModal = ({ candidate, onClose, onUpdate, addHistoryEvent }) => {
    const [offer, setOffer] = useState({
        recruiterName: 'BRAULIO GOMEZ',
        employer: 'MULTIEMPLEOS',
        clientCompany: 'HUAWEI TECHNOLOGIES',
        position: '',
        salary: '',
        startDate: '',
        contractType: 'OBRA O LABOR DETERMINADA'
    });
    const handleChange = (e) => {
        const { name, value } = e.target;
        const isUpperCaseField = ['recruiterName', 'clientCompany', 'position'];
        const finalValue = isUpperCaseField.includes(name) ? value.toUpperCase() : value;
        setOffer({ ...offer, [name]: finalValue });
    };

    const handleSend = (method) => {
        let formattedDate = offer.startDate;
        if (offer.startDate) {
            const date = new Date(offer.startDate + 'T00:00:00');
            formattedDate = date.toLocaleDateString('es-CO', { year: 'numeric', month: 'long', day: 'numeric' }).toUpperCase();
        }

        const body = `Hola, ${candidate.name.toUpperCase()}, cordial saludo!!

Soy ${offer.recruiterName}, la persona encargada de tu proceso de ingreso para ${offer.clientCompany} por intermedio de la empresa ${offer.employer} y te comparto las condiciones laborales enviadas por el cliente para que nos confirmes: 

Usuaria: ${offer.clientCompany}
Aspirante: ${candidate.cedula} - ${candidate.name.toUpperCase()}
Cargo: ${offer.position}
Salario: ${Number(offer.salary).toLocaleString('es-CO')}
Fecha Ingreso: ${formattedDate}
Tipo de Contrato: ${offer.contractType}

Por favor confírmame si estás de acuerdo con las condiciones enviadas para seguir con el proceso respondiendo a este mensaje con el texto "ACEPTO LA OFERTA".`;
        
        if (method === 'email') {
            window.location.href = `mailto:${candidate.email}?subject=Oferta Laboral&body=${encodeURIComponent(body)}`;
        } else { // whatsapp
            window.open(`https://wa.me/${candidate.phone}?text=${encodeURIComponent(body)}`, '_blank');
        }
        
        onUpdate(candidate.id, { status: 'offer-sent' });
        addHistoryEvent(candidate, 'Oferta Laboral Enviada', `Se envió oferta para el cargo de '${offer.position}' por ${method}.`);
        onClose();
    };

    return (
        <>
            <h2 className="text-xl font-bold p-6 border-b">Enviar Oferta Laboral a {candidate.name}</h2>
            <form className="p-6 space-y-4 overflow-y-auto">
                <div className="grid grid-cols-2 gap-4">
                    <input name="recruiterName" placeholder="Tu Nombre (Reclutador)" value={offer.recruiterName} onChange={handleChange} className="w-full p-2 border rounded" style={{ textTransform: 'uppercase' }} />
                    <select name="employer" value={offer.employer} onChange={handleChange} className="w-full p-2 border rounded">
                        <option value="MULTIEMPLEOS">Multiempleos</option>
                        <option value="PEOPLE SOLUTIONS">People Solutions</option>
                    </select>
                </div>
                <input name="clientCompany" placeholder="Empresa Usuaria (Cliente)" value={offer.clientCompany} onChange={handleChange} className="w-full p-2 border rounded" style={{ textTransform: 'uppercase' }} />
                <input name="position" placeholder="Cargo" value={offer.position} onChange={handleChange} className="w-full p-2 border rounded" style={{ textTransform: 'uppercase' }} required />
                <input name="salary" type="number" placeholder="Salario (sin puntos)" value={offer.salary} onChange={handleChange} className="w-full p-2 border rounded" required />
                <input name="startDate" type="date" placeholder="Fecha Ingreso" value={offer.startDate} onChange={handleChange} className="w-full p-2 border rounded" required />
                <select name="contractType" value={offer.contractType} onChange={handleChange} className="w-full p-2 border rounded">
                    <option value="OBRA O LABOR DETERMINADA">Obra o Labor Determinada</option>
                    <option value="INDEFINIDO">Indefinido</option>
                </select>
            </form>
            <div className="p-4 bg-gray-50 border-t flex justify-end space-x-2">
                <button type="button" onClick={onClose} className="px-4 py-2 bg-gray-200 rounded">Cancelar</button>
                <button type="button" onClick={() => handleSend('email')} className="flex items-center px-4 py-2 bg-blue-500 text-white rounded"><Mail /> Enviar por Correo</button>
                <button type="button" onClick={() => handleSend('whatsapp')} className="flex items-center px-4 py-2 bg-green-500 text-white rounded"><Phone /> Enviar por WhatsApp</button>
            </div>
        </>
    );
};

const SendExamsModal = ({ candidate, onClose, onUpdate, addHistoryEvent }) => {
    const [examData, setExamData] = useState({ centerEmail: '', details: '' });
    const handleChange = (e) => setExamData({ ...examData, [e.target.name]: e.target.value });

    const handleSend = () => {
        const subject = `Orden de Exámenes Médicos Ocupacionales - ${candidate.name}`;
        const body = `Buen día,\n\nPor medio del presente, autorizamos la realización de exámenes médicos de ingreso para el candidato:\n\nNombre: ${candidate.name}\nCédula: ${candidate.cedula}\n\nDetalles adicionales: ${examData.details}\n\nQuedamos atentos a los resultados.\n\nGracias.`;
        window.location.href = `mailto:${examData.centerEmail}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;
        onUpdate(candidate.id, { status: 'medical-exams' });
        addHistoryEvent(candidate, 'Enviado a Exámenes Médicos', `Se generó orden para el centro médico en ${examData.centerEmail}.`);
        onClose();
    };

    return (
        <>
            <h2 className="text-xl font-bold p-6 border-b">Enviar a Exámenes Médicos</h2>
            <div className="p-6 space-y-4">
                <input name="centerEmail" type="email" placeholder="Correo del Centro Médico" onChange={handleChange} className="w-full p-2 border rounded" required />
                <textarea name="details" placeholder="Instrucciones o detalles adicionales para el centro médico" onChange={handleChange} className="w-full p-2 border rounded" rows="3"></textarea>
            </div>
            <div className="p-4 bg-gray-50 border-t flex justify-end space-x-2">
                <button onClick={onClose} className="px-4 py-2 bg-gray-200 rounded">Cancelar</button>
                <button onClick={handleSend} className="flex items-center px-4 py-2 bg-blue-500 text-white rounded"><Mail /> Enviar Orden</button>
            </div>
        </>
    );
};

const SendDocsModal = ({ candidate, onClose, onUpdate, addHistoryEvent }) => {
    const [documents, setDocuments] = useState("- Hoja de vida actualizada\n- Fotocopia de la cédula al 150%\n- Certificados laborales\n- Certificados de estudio");
    
    const handleSend = (method) => {
        const body = `Hola ${candidate.name},\n\nPara continuar con tu proceso de contratación, por favor reúne y envía los siguientes documentos:\n\n${documents}\n\nGracias.`;
        
        if (method === 'email') {
            window.location.href = `mailto:${candidate.email}?subject=Documentos para Contratación&body=${encodeURIComponent(body)}`;
        } else { // whatsapp
            window.open(`https://wa.me/${candidate.phone}?text=${encodeURIComponent(body)}`, '_blank');
        }
        
        onUpdate(candidate.id, { status: 'documents-requested' });
        addHistoryEvent(candidate, 'Documentos Solicitados', `Se envió la lista de documentos por ${method}.`);
        onClose();
    };

    return (
        <>
            <h2 className="text-xl font-bold p-6 border-b">Solicitar Documentos de Contratación</h2>
            <div className="p-6 space-y-4">
                <label className="font-semibold">Lista de documentos a solicitar:</label>
                <textarea value={documents} onChange={(e) => setDocuments(e.target.value)} className="w-full p-2 border rounded" rows="6"></textarea>
            </div>
            <div className="p-4 bg-gray-50 border-t flex justify-end space-x-2">
                <button onClick={onClose} className="px-4 py-2 bg-gray-200 rounded">Cancelar</button>
                <button onClick={() => handleSend('email')} className="flex items-center px-4 py-2 bg-blue-500 text-white rounded"><Mail /> Enviar por Correo</button>
                <button onClick={() => handleSend('whatsapp')} className="flex items-center px-4 py-2 bg-green-500 text-white rounded"><Phone /> Enviar por WhatsApp</button>
            </div>
        </>
    );
};
