"""Regression coverage for JD's generated category/size mappings."""
import copy
import json
import unittest
import threading
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer

from jd_form_listing import JdFormListing, JdFormListingError


BASE_SIZES = [
    {"base_sku_id": "11", "base_item_id": "item-1", "size": "S", "value_key": "base-S"},
    {"base_sku_id": "12", "base_item_id": "item-1", "size": "M", "value_key": "base-M"},
    {"base_sku_id": "13", "base_item_id": "item-1", "size": "L", "value_key": "base-L"},
    {"base_sku_id": "14", "base_item_id": "item-1", "size": "XL", "value_key": "base-XL"},
    {"base_sku_id": "15", "base_item_id": "item-1", "size": "2XL", "value_key": "base-2XL"},
]


def initial_data():
    sizes = ["155", "105", "155", "46", "45"]
    rows = []
    for index, size in enumerate(sizes):
        rows.append({
            "baseSkuId": 11 + index, "outerSkuId": "sku-" + str(11 + index),
            "jdPrice": 599, "stockNum": 100,
            "skuSpecifications": json.dumps([
                {"name": "颜色", "nameKey": "颜色", "value": "咖啡色", "valueKey": "coffee", "checked": True},
                {"name": "尺码", "nameKey": "尺码", "value": size, "valueKey": size,
                 "propId": 1000020301, "checked": True,
                 "extendValues": {"14262": {"id": 14262, "value": size, "valueId": 1137504}}},
            ]),
        })
    return {"id": None, "baseItemId": "item-1", "categoryId": 11224,
            "skuList": rows, "specifications": json.dumps([
                {"name": "颜色", "values": [{"value": "咖啡色", "valueKey": "coffee", "checked": True}]},
                {"name": "尺码", "nameKey": "尺码", "structured": False,
                 "values": [json.loads(row["skuSpecifications"])[1] for row in rows]},
            ])}


class JdSizeRecoveryTests(unittest.TestCase):
    def restore(self, data, base=BASE_SIZES):
        restore = getattr(JdFormListing, "_restore_initialized_sizes", None)
        self.assertTrue(callable(restore), "JD 初始化尚未按基础 SKU 恢复真实尺码")
        return restore(data, base)

    def test_restores_colliding_sizes_by_sku_id_without_changing_other_fields(self):
        data = initial_data()
        original = copy.deepcopy(data)
        # API order must not decide which SKU receives S or M.
        data["skuList"].reverse()
        restored, report = self.restore(data)
        self.assertEqual([json.loads(row["skuSpecifications"])[1]["value"]
                          for row in restored["skuList"]], ["2XL", "XL", "L", "M", "S"])
        self.assertEqual([v["value"] for v in json.loads(restored["specifications"])[1]["values"]],
                         ["S", "M", "L", "XL", "2XL"])
        self.assertEqual({str(row["baseSkuId"]) for row in restored["skuList"]}, {"11", "12", "13", "14", "15"})
        for row in restored["skuList"]:
            specs = json.loads(row["skuSpecifications"])
            self.assertEqual(specs[0]["valueKey"], "coffee")
            self.assertEqual(specs[1]["extendValues"], {})
            self.assertEqual(row["jdPrice"], 599)
            self.assertEqual(row["stockNum"], 100)
            self.assertEqual(specs[1]["propId"], 1000020301)
        self.assertEqual(len(report), 5)
        self.assertEqual(data["specifications"], original["specifications"])
        self.assertEqual(json.loads(data["skuList"][-1]["skuSpecifications"])[1]["value"], "155")

    def test_leaves_saved_platform_data_unchanged(self):
        data = initial_data()
        data["id"] = "saved-jd-1"
        restored, report = self.restore(data)
        self.assertEqual(restored, data)
        self.assertEqual(report, ())

    def test_rejects_missing_or_repeated_sku_identity(self):
        for kind in ("missing", "duplicate"):
            with self.subTest(kind=kind):
                data = initial_data()
                data["skuList"][1]["baseSkuId"] = None if kind == "missing" else 11
                with self.assertRaisesRegex(JdFormListingError, "SKU"):
                    self.restore(data)

    def test_rejects_wrong_product_and_incomplete_sku_set(self):
        data = initial_data()
        data["baseItemId"] = "other-product"
        with self.assertRaisesRegex(JdFormListingError, "商品|SKU"):
            self.restore(data)
        data = initial_data()
        data["skuList"].pop()
        with self.assertRaisesRegex(JdFormListingError, "SKU"):
            self.restore(data)

    def test_reuses_same_size_key_across_colors_without_merging_skus(self):
        data = initial_data()
        extra = copy.deepcopy(data["skuList"][0])
        extra["baseSkuId"] = 16
        specs = json.loads(extra["skuSpecifications"])
        specs[0].update(value="黑色", valueKey="black")
        extra["skuSpecifications"] = json.dumps(specs)
        data["skuList"].append(extra)
        base = BASE_SIZES + [{**BASE_SIZES[0], "base_sku_id": "16"}]
        restored, _ = self.restore(data, base)
        self.assertEqual(len(restored["skuList"]), 6)
        self.assertEqual(len(json.loads(restored["specifications"])[1]["values"]), 5)
        self.assertEqual(json.loads(restored["skuList"][-1]["skuSpecifications"])[1]["valueKey"], "base-S")


class JdSizeRecoveryBrowserTests(unittest.IsolatedAsyncioTestCase):
    async def asyncSetUp(self):
        from playwright.async_api import async_playwright
        self.pw = await async_playwright().start()
        self.browser = await self.pw.chromium.launch(channel="chrome", headless=True)
        self.page = await self.browser.new_page()

    async def asyncTearDown(self):
        await self.browser.close()
        await self.pw.stop()
        if hasattr(self, "server"):
            self.server.shutdown()
            self.server.server_close()

    async def test_size_verification_reads_owner_above_table_component(self):
        await self.page.set_content('<div class="block-specification-list"></div>')
        await self.page.evaluate('''() => {
          const rows=[{baseSkuId:11,skuSpecifications:[{name:'尺码',value:'S'}]}];
          document.querySelector('.block-specification-list').__vue__ = {
            platform:'jd',list:rows,$parent:{platform:'jd',skuList:rows}};
        }''')
        listing = JdFormListing(self.page, self.page.locator('body'), None)
        listing.panel = self.page.locator('body')
        listing._base_size_skus = BASE_SIZES[:1]
        self.assertEqual(await listing._verify_base_size_skus(), {'row_count': 1, 'sizes': ('S',)})

    async def test_open_restores_sizes_before_page_collapses_generated_duplicates(self):
        data = initial_data()
        base_rows = [{"id": int(row["base_sku_id"]), "baseItemId": "item-1",
                      "skuSpecifications": [{"name": "尺码", "value": row["size"], "valueKey": row["value_key"]}]}
                     for row in BASE_SIZES]
        html = '''<meta charset="utf-8"><div id="base"><div class="block-specification-list"></div></div>
          <button role="tab" aria-selected="false" onclick="loadJd(this)">京东资料</button>
          <div role="tabpanel" aria-label="京东资料" style="display:none">
            <div class="block-specification-list"></div><div id="values"></div>
          </div><script>
          document.querySelector('#base .block-specification-list').__vue__ = {
            platform:'base',skuList:BASE_ROWS,specifications:[]};
          async function loadJd(button){
            // The real tab becomes visible before its detail request finishes.
            document.querySelector('[role=tabpanel]').style.display='block';
            const data=(await (await fetch('/jd/detail.json?baseItemId=item-1')).json()).data;
            window.jdData=data;
            const groups=JSON.parse(data.specifications);
            const size=groups.find(g=>g.name==='尺码');
            const values=[...new Set(size.values.map(v=>v.value))];
            document.getElementById('values').innerText=values.join(',');
            document.querySelector('[role=tabpanel] .block-specification-list').__vue__ = {
              platform:'jd',specifications:groups,skuList:data.skuList.map(row=>({...row,
                skuSpecifications:JSON.parse(row.skuSpecifications)}))};
            button.setAttribute('aria-selected','true');
            document.querySelector('[role=tabpanel]').style.display='block';
          }</script>'''.replace('BASE_ROWS', json.dumps(base_rows))
        class Handler(BaseHTTPRequestHandler):
            def do_GET(self):
                is_detail = self.path.startswith('/jd/detail.json')
                body = json.dumps({"result": 1, "data": data}) if is_detail else html
                self.send_response(200)
                self.send_header('Content-Type', ('application/json' if is_detail else 'text/html') + '; charset=utf-8')
                self.end_headers()
                self.wfile.write(body.encode('utf-8'))

            def log_message(self, *args):
                pass
        self.server = ThreadingHTTPServer(('127.0.0.1', 0), Handler)
        threading.Thread(target=self.server.serve_forever, daemon=True).start()
        await self.page.goto('http://127.0.0.1:' + str(self.server.server_port))
        listing = JdFormListing(self.page, self.page.locator('body'), None)
        await listing.open()
        self.assertEqual(await self.page.locator('#values').inner_text(), 'S,M,L,XL,2XL')
        self.assertEqual(await self.page.evaluate('jdData.skuList.map(s=>s.baseSkuId)'), [11, 12, 13, 14, 15])
        # A wrongly bound value with a valid ID must also be restored.
        self.assertEqual(await self.page.evaluate('JSON.parse(jdData.skuList[4].skuSpecifications)[1].value'), '2XL')
        await listing._verify_base_size_skus()
        # Even a numeric size that has an official binding is still the wrong
        # size for this SKU. Verification must check its identity and value.
        await self.page.evaluate('''() => {
          const vm=document.querySelector('[role=tabpanel] .block-specification-list').__vue__;
          vm.skuList[0].skuSpecifications[1].value='45';
        }''')
        with self.assertRaisesRegex(JdFormListingError, '尺码.*不一致'):
            await listing._verify_base_size_skus()
