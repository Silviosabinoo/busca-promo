
/* ORGANIZAÇÃO DO CADASTRO DE OFERTAS */
.offers-manager #offerForm {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(min(100%, 210px), 1fr));
  gap: 18px;
  align-items: end;
}

.offers-manager #offerForm .grow,
.offers-manager #offerForm .price-field {
  width: 100%;
  min-width: 0;
}

.offers-manager #offerForm label {
  min-height: 40px;
  line-height: 1.4;
  margin-bottom: 7px;
}

.offers-manager #offerForm input,
.offers-manager #offerForm select {
  width: 100%;
  min-width: 0;
  min-height: 48px;
}

.offers-manager #offerForm button {
  min-height: 48px;
  align-self: end;
  white-space: nowrap;
}

@media (max-width: 600px) {
  .offers-manager #offerForm {
    grid-template-columns: 1fr;
  }

  .offers-manager #offerForm label {
    min-height: auto;
  }

  .offers-manager #offerForm button {
    width: 100%;
  }
}
