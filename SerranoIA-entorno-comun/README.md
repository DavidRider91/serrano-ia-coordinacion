# Entorno común de Serrano IA
Copia aislada; no altera 12784 ni 12785. No conectar a una cuenta ni a la nube por defecto.

1. La consulta normal va a Ollama y no deja un encargo.
2. Solo tras confirmar que se comparte el texto se registra un encargo. El resultado conserva su identificador y vuelve al mismo cliente.
3. Jarvis coordina el alcance y la entrega. ChatGPT puede estructurar y sintetizar, Work puede ejecutar tareas de aplicaciones, Codex puede trabajar con código. Las etiquetas del prototipo no autentican a estos productos. El acceso real requiere una sesión o adaptador autorizado para cada uno; no se asume una conexión entre llamadas.
4. En la primera prueba externa solo entran datos ficticios. Verificar la identidad del participante, su acceso al mismo espacio y el retorno por ID. No ejecutar comandos propuestos por el modelo ni usar credenciales o historiales como entrada. El destino por defecto es el iPad; otros destinos se confirman por encargo.
5. Antes de usar datos reales falta definir caducidad/borrado de la cola persistente, resolver la autorización de cada participante y verificar de extremo a extremo desde un iPad físico.
 
Prueba local reproducible: node --test. El caso HTTP usa un motor simulado y un trabajador de prueba; no demuestra conexión con productos externos.
