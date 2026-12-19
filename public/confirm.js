const deleteForm = document.querySelector('#delete-form')

if (deleteForm) {
  deleteForm.addEventListener('submit', event => {
    if (!confirm('Delete this plant from your garden?')) event.preventDefault()
  })
}
