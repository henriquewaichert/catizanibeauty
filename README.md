rules_version = '2';
service cloud.firestore {
  match /databases/{database}/documents {
    function owner(uid) { return request.auth != null && request.auth.uid == uid; }
    match /customers/{uid} {
      allow read: if owner(uid);
      allow create, update: if owner(uid)
        && request.resource.data.keys().hasOnly(['name','phone'])
        && request.resource.data.name is string && request.resource.data.name.size() <= 70
        && request.resource.data.phone is string && request.resource.data.phone.size() <= 20;
      allow delete: if false;
      match /requests/{id} {
        // Cliente pode solicitar, mas nunca confirmar um horário ou pagamento.
        allow read: if owner(uid);
        allow create: if owner(uid)
          && request.resource.data.keys().hasOnly(['id','services','serviceIds','date','time','duration','price','modality','status','name','phone','notes','createdAt'])
          && request.resource.data.id == id
          && request.resource.data.status == 'Pendente'
          && request.resource.data.services is list && request.resource.data.services.size() > 0 && request.resource.data.services.size() <= 8
          && request.resource.data.serviceIds is list && request.resource.data.serviceIds.size() == request.resource.data.services.size()
          && request.resource.data.date is string && request.resource.data.date.matches('^[0-9]{4}-[0-9]{2}-[0-9]{2}$')
          && request.resource.data.time is string && request.resource.data.time.matches('^[0-9]{2}:[0-9]{2}$')
          && request.resource.data.duration is int && request.resource.data.duration > 0 && request.resource.data.duration <= 600
          && request.resource.data.price is number && request.resource.data.price >= 0
          && request.resource.data.modality is string && request.resource.data.modality.size() <= 80
          && request.resource.data.name is string && request.resource.data.name.size() <= 70
          && request.resource.data.phone is string && request.resource.data.phone.size() <= 20
          && request.resource.data.notes is string && request.resource.data.notes.size() <= 250
          && request.resource.data.createdAt is int;
        allow update: if owner(uid) && resource.data.status == 'Pendente'
          && request.resource.data.status == 'Cancelado'
          && request.resource.data.diff(resource.data).affectedKeys().hasOnly(['status']);
        allow delete: if false;
      }
    }
    match /{document=**} { allow read, write: if false; }
  }
}
