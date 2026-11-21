type AlertIcon = "success" | "error" | "info";

async function createToast() {
  const { default: Swal } = await import("sweetalert2");
  return Swal.mixin({
    toast: true,
    position: "top-end",
    showConfirmButton: false,
    timer: 3200,
    timerProgressBar: true,
    customClass: {
      popup: "COLLECTA-alert-toast",
      title: "COLLECTA-alert-title",
    },
  });
}

let toastPromise: ReturnType<typeof createToast> | undefined;

function showToast(icon: AlertIcon, title: string, text?: string) {
  if (!toastPromise) toastPromise = createToast();
  return toastPromise.then((toast) => toast.fire({ icon, title, text }));
}

export const notify = {
  success(title: string, text?: string) {
    return showToast("success", title, text);
  },
  error(title: string, text?: string) {
    return showToast("error", title, text);
  },
  errorDialog(title: string, text: string, confirmButtonText = "Compris") {
    return import("sweetalert2").then(({ default: Swal }) =>
      Swal.fire({
        icon: "error",
        title,
        text,
        confirmButtonText,
        customClass: {
          popup: "COLLECTA-alert-dialog",
          title: "COLLECTA-alert-title",
          confirmButton: "COLLECTA-alert-confirm",
        },
        buttonsStyling: false,
      }),
    );
  },
  info(title: string, text?: string) {
    return showToast("info", title, text);
  },
};

export async function confirmAction(
  title: string,
  text: string,
  confirmButtonText = "Confirmer",
  cancelButtonText = "Annuler",
): Promise<boolean> {
  const { default: Swal } = await import("sweetalert2");
  const result = await Swal.fire({
    icon: "warning",
    title,
    text,
    showCancelButton: true,
    confirmButtonText,
    cancelButtonText,
    reverseButtons: true,
    focusCancel: true,
    customClass: {
      popup: "COLLECTA-alert-dialog",
      title: "COLLECTA-alert-title",
      confirmButton: "COLLECTA-alert-confirm",
      cancelButton: "COLLECTA-alert-cancel",
    },
    buttonsStyling: false,
  });

  return result.isConfirmed;
}
