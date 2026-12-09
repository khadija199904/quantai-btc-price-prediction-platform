import os
import requests
import pandas as pd
import streamlit as st
import altair as alt

API_URL = os.getenv("API_URL", "http://localhost:8000")

st.set_page_config(page_title="QuantAI BTC", page_icon="₿", layout="wide")

if "token" not in st.session_state:
    st.session_state.token = None


def auth_headers():
    return {"Authorization": f"Bearer {st.session_state.token}"}

st.sidebar.title("Compte")
if st.session_state.token is None:
    mode = st.sidebar.radio("Action", ["Connexion", "Inscription"])
    username = st.sidebar.text_input("Nom d'utilisateur")
    password = st.sidebar.text_input("Mot de passe", type="password")
    if st.sidebar.button(mode):
        # Attention : les routes sont préfixées deux fois dans l'API
        endpoint = "login" if mode == "Connexion" else "register"
        try:
            r = requests.post(
                f"{API_URL}/auth/auth/{endpoint}",
                json={"username": username, "password": password},
                timeout=10,
            )
            if r.status_code == 200:
                if mode == "Connexion":
                    st.session_state.token = r.json()["access_token"]
                    st.rerun()
                else:
                    st.sidebar.success("Compte créé, connectez-vous.")
            else:
                st.sidebar.error(r.json().get("detail", "Erreur"))
        except requests.RequestException as e:
            st.sidebar.error(f"API injoignable : {e}")
else:
    st.sidebar.success("Connecté")
    if st.sidebar.button("Déconnexion"):
        st.session_state.token = None
        st.rerun()

# ---------- Contenu principal ----------
st.title("₿ QuantAI – Bitcoin Price Prediction")
tab_pred, tab_ana = st.tabs(["🔮 Prédiction", "📊 Analytics"])

with tab_pred:
    if st.session_state.token is None:
        st.info("Connectez-vous pour obtenir une prédiction.")
    elif st.button("Lancer la prédiction", use_container_width=True):
        with st.spinner("Calcul de la prédiction en cours avec PySpark..."):
            r = requests.post(
                f"{API_URL}/predict/predict", headers=auth_headers(), timeout=120
            )
        if r.status_code == 200 and r.json().get("status") == "success":
            data = r.json()
            curr = data.get("current_price", 0.0)
            pred = data.get("prediction", 0.0)
            var_dollar = data.get("variation_dollar", 0.0)
            var_pct = data.get("variation_pct", 0.0)
            signal = data.get("signal", "NEUTRAL")
            timestamp = data.get("timestamp", "Dernière bougie")

            st.write(f"📅 **Date des données d'entrée :** `{timestamp}`")
            
            # 3 Métriques comparatives
            col1, col2, col3 = st.columns(3)
            with col1:
                st.metric(
                    label="💵 Prix Actuel ($P_t$)",
                    value=f"{curr:,.2f} $"
                )
            with col2:
                st.metric(
                    label="🔮 Prix Prédit à 10 min ($P_{t+10}$)",
                    value=f"{pred:,.2f} $",
                    delta=f"{var_dollar:+,.2f} $ ({var_pct:+.2f} %)"
                )
            with col3:
                st.metric(
                    label="⏱️ Horizon de Prédiction",
                    value="+10 Minutes"
                )

            # Signal de trading clair et visuel
            st.divider()
            if signal == "BUY":
                st.success(f"🟢 **SIGNAL DE TRADING : ACHAT (BUY / LONG)**\n\nLe modèle anticipe une hausse de **{var_dollar:+,.2f} $** ({var_pct:+.2f} %) au cours des 10 prochaines minutes.")
            elif signal == "SELL":
                st.error(f"🔴 **SIGNAL DE TRADING : VENTE (SELL / SHORT)**\n\nLe modèle anticipe une baisse de **{var_dollar:+,.2f} $** ({var_pct:+.2f} %) au cours des 10 prochaines minutes.")
            else:
                st.info("⚪ **SIGNAL DE TRADING : NEUTRE**\n\nPas de variation significative détectée.")

            st.caption("ℹ️ *Modèle utilisé : Linear Regression ElasticNet entraîné via Apache Airflow et PySpark sur les indicateurs techniques (Moyennes mobiles, Returns, Taker Ratio).*")
        else:
            st.error(f"Échec de la prédiction ({r.status_code}) : {r.text}")

with tab_ana:
    st.subheader("⚙️ Paramètres d'analyse")
    c_ctrl1, c_ctrl2 = st.columns(2)
    with c_ctrl1:
        limit = st.slider("Points d'historique (bougies)", 20, 500, 150)
    with c_ctrl2:
        hours = st.slider("Fenêtre d'agrégation volume (heures)", 1, 72, 24)

    if st.button("🔄 Charger les analytics", use_container_width=True):
        try:
            with st.spinner("Récupération des métriques depuis PostgreSQL..."):
                s = requests.get(f"{API_URL}/analytics/summary", timeout=10)
                t = requests.get(f"{API_URL}/analytics/trends", params={"limit": limit}, timeout=10)
                v = requests.get(f"{API_URL}/analytics/volume", params={"hours": hours}, timeout=10)

            # 1. Résumé du marché
            st.divider()
            st.subheader("📊 Résumé du Marché (BTC/USDT)")
            if s.ok:
                summary = s.json()
                price = summary.get("current_price", 0.0)
                change_24h = summary.get("price_change_24h", 0.0)
                change_pct = summary.get("price_change_percent", 0.0)
                vol_24h = summary.get("volume_24h", 0.0)
                last_up = summary.get("last_update", "")
                
                # Formatage de la date
                if last_up:
                    try:
                        last_up_fmt = pd.to_datetime(last_up).strftime("%d/%m/%Y %H:%M:%S")
                    except Exception:
                        last_up_fmt = str(last_up)
                else:
                    last_up_fmt = "N/A"

                col_s1, col_s2, col_s3 = st.columns(3)
                with col_s1:
                    st.metric(
                        label="💵 Dernier Prix Connu",
                        value=f"{price:,.2f} $",
                        delta=f"{change_24h:+,.2f} $ ({change_pct:+.2f} %)"
                    )
                with col_s2:
                    st.metric(
                        label="📦 Volume Global (24h)",
                        value=f"{vol_24h:,.2f} BTC"
                    )
                with col_s3:
                    st.metric(
                        label="🕒 Dernière mise à jour",
                        value=last_up_fmt
                    )
            else:
                st.warning("Aucune donnée de résumé disponible.")

            # 2. Graphique des Tendances de Prix
            st.divider()
            st.subheader("📈 Évolution du Prix de Clôture")
            if t.ok and t.json():
                df_trends = pd.DataFrame(t.json())
                df_trends["timestamp"] = pd.to_datetime(df_trends["timestamp"])
                df_chart = df_trends.set_index("timestamp")[["close_price"]]
                
                # KPIs rapides sur la période
                min_p = df_chart["close_price"].min()
                max_p = df_chart["close_price"].max()
                avg_p = df_chart["close_price"].mean()
                
                kpi1, kpi2, kpi3 = st.columns(3)
                kpi1.caption(f"📉 **Minimum :** {min_p:,.2f} $")
                kpi2.caption(f"📊 **Moyenne :** {avg_p:,.2f} $")
                kpi3.caption(f"📈 **Maximum :** {max_p:,.2f} $")

                # Graphique interactif Altair avec zoom dynamique (axe Y non fixé à 0)
                price_chart = (
                    alt.Chart(df_trends)
                    .mark_line(color="#29B5E8", strokeWidth=2.5)
                    .encode(
                        x=alt.X("timestamp:T", title="Date & Heure", axis=alt.Axis(format="%d/%m %H:%M")),
                        y=alt.Y(
                            "close_price:Q",
                            title="Prix de Clôture ($)",
                            scale=alt.Scale(zero=False, padding=15)
                        ),
                        tooltip=[
                            alt.Tooltip("timestamp:T", title="Horodatage", format="%d/%m/%Y %H:%M:%S"),
                            alt.Tooltip("close_price:Q", title="Prix BTC", format="$,.2f")
                        ]
                    )
                    .properties(height=380)
                    .interactive()
                )
                st.altair_chart(price_chart, use_container_width=True)

                with st.expander("📋 Voir les données brutes sous forme de tableau"):
                    st.dataframe(df_trends, use_container_width=True)
            else:
                st.info("Données de tendance indisponibles pour le moment.")

            # 3. Métriques de Volume
            st.divider()
            st.subheader("📊 Métriques de Volume")
            if v.ok:
                vol_data = v.json()
                tot_vol = vol_data.get("total_volume", 0.0)
                avg_vol = vol_data.get("avg_volume", 0.0)
                max_vol = vol_data.get("max_volume", 0.0)

                v1, v2, v3 = st.columns(3)
                v1.metric("📦 Volume Cumulé", f"{tot_vol:,.2f} BTC")
                v2.metric("⚡ Volume Moyen / bougie", f"{avg_vol:,.3f} BTC")
                v3.metric("🔥 Pic de Volume (Max)", f"{max_vol:,.2f} BTC")
        except requests.RequestException as e:
            st.error(f"API injoignable : {e}")