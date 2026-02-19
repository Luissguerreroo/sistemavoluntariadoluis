document.addEventListener("DOMContentLoaded", function () {
    const avatarModal = document.getElementById("avatarModal");
    const openBtn = document.getElementById("openAvatarModal");
    const closeBtn = document.getElementById("closeModal");
    const uploadForm = document.getElementById("uploadForm");
    const fotoInput = document.getElementById("fotoInput");
    const previewImg = document.getElementById("previewImg");
    const previewPlaceholder = document.getElementById("previewPlaceholder");
    const btnGuardar = document.getElementById("btnGuardarFoto");
    const btnSeleccionar = document.getElementById("btnSeleccionarFoto");
    const nombreArchivo = document.getElementById("nombreArchivo");

    if (!avatarModal || !openBtn || !closeBtn || !uploadForm || !fotoInput || !previewImg || !previewPlaceholder || !btnGuardar || !btnSeleccionar || !nombreArchivo) {
        return;
    }

    function cerrarModal() {
        avatarModal.classList.remove("active");
        uploadForm.reset();
        previewImg.classList.remove("visible");
        previewPlaceholder.style.display = "flex";
        nombreArchivo.textContent = "Seleccionar imagen";
    }

    openBtn.addEventListener("click", function () {
        avatarModal.classList.add("active");
    });

    closeBtn.addEventListener("click", cerrarModal);

    avatarModal.addEventListener("click", function (e) {
        if (e.target === avatarModal) {
            cerrarModal();
        }
    });

    btnSeleccionar.addEventListener("click", function () {
        fotoInput.click();
    });

    fotoInput.addEventListener("change", function () {
        const file = this.files[0];
        if (!file) {
            return;
        }
        if (file.size > 5 * 1024 * 1024) {
            alert("El archivo es demasiado grande. Maximo 5 MB.");
            this.value = "";
            return;
        }
        nombreArchivo.textContent = file.name;
        const reader = new FileReader();
        reader.onload = function (e) {
            previewImg.src = e.target.result;
            previewImg.classList.add("visible");
            previewPlaceholder.style.display = "none";
        };
        reader.readAsDataURL(file);
    });

    uploadForm.addEventListener("submit", function (e) {
        e.preventDefault();
        const formData = new FormData(uploadForm);
        btnGuardar.disabled = true;

        fetch(window.location.pathname.split("/").slice(0, 2).join("/") + "/foto-perfil", {
            method: "POST",
            body: formData
        })
            .then((response) => response.json())
            .then((data) => {
                if (data.success) {
                    const avatarDiv = document.querySelector(".user-profile .avatar");
                    avatarDiv.innerHTML = '<img src="' + data.fotoUrl + '" alt="Foto de perfil" class="avatar-img">';
                } else {
                    alert(data.message || "Error al subir la foto");
                }
            })
            .catch(() => {
                alert("Error de conexion al subir la foto");
            })
            .finally(() => {
                btnGuardar.disabled = false;
                cerrarModal();
            });
    });
});
